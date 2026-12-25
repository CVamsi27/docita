// DPDP: spans carry metadata only — model, token counts, latency and status.
// Prompts, responses, error messages and patient data are never recorded or
// exported. Tracing is opt-in: without OTEL_EXPORTER_OTLP_ENDPOINT the SDK is
// never started and every call goes straight through.
import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { resourceFromAttributes } from '@opentelemetry/resources';
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';
import { SpanStatusCode, trace, type Tracer } from '@opentelemetry/api';
import { getEnv } from '@/shared/modules/config/app-config';

export interface AiTraceUsage {
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
}

export interface AiTraceCall<T> {
  value: T;
  usage?: AiTraceUsage;
}

export interface AiTraceMetadata {
  model: string;
  temperature?: number;
  jsonMode?: boolean;
  cached?: boolean;
}

@Injectable()
export class AiTracingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AiTracingService.name);
  private sdk: NodeSDK | undefined;
  private tracer: Tracer | undefined;

  onModuleInit(): void {
    const env = getEnv();
    if (!env.OTEL_EXPORTER_OTLP_ENDPOINT) return;

    this.sdk = new NodeSDK({
      resource: resourceFromAttributes({
        [ATTR_SERVICE_NAME]: 'docita-api',
        [ATTR_SERVICE_VERSION]: env.APP_VERSION,
      }),
      traceExporter: new OTLPTraceExporter(),
    });
    this.sdk.start();
    this.tracer = trace.getTracer('docita-ai');
    this.logger.log('OpenTelemetry tracing enabled for AI calls.');
  }

  async onModuleDestroy(): Promise<void> {
    await this.sdk?.shutdown();
    this.sdk = undefined;
    this.tracer = undefined;
  }

  isEnabled(): boolean {
    return this.tracer !== undefined;
  }

  /**
   * Records that a call was served from the local cache instead of reaching
   * the provider. Useful for cost gates: a cache hit costs no tokens.
   */
  async traceAiCacheHit(
    name: string,
    metadata: AiTraceMetadata,
  ): Promise<void> {
    const tracer = this.tracer;
    if (!tracer) return;

    await tracer.startActiveSpan(name, async (span) => {
      span.setAttribute('gen_ai.request.model', metadata.model);
      span.setAttribute('docita.ai.cached', true);
      span.setStatus({ code: SpanStatusCode.OK });
      span.end();
    });
  }

  /**
   * Runs an AI call inside a span. The span records the model, the token
   * counts and the outcome — never the prompt or the response.
   */
  async traceAiCall<T>(
    name: string,
    metadata: AiTraceMetadata,
    call: () => Promise<AiTraceCall<T>>,
  ): Promise<T> {
    const tracer = this.tracer;
    if (!tracer) {
      const { value } = await call();
      return value;
    }

    return tracer.startActiveSpan(name, async (span) => {
      span.setAttribute('gen_ai.request.model', metadata.model);
      if (metadata.temperature !== undefined) {
        span.setAttribute('gen_ai.request.temperature', metadata.temperature);
      }
      if (metadata.jsonMode !== undefined) {
        span.setAttribute('gen_ai.request.json_mode', metadata.jsonMode);
      }
      if (metadata.cached !== undefined) {
        span.setAttribute('docita.ai.cached', metadata.cached);
      }

      try {
        const { value, usage } = await call();
        if (usage) {
          if (usage.inputTokens !== undefined) {
            span.setAttribute('gen_ai.usage.input_tokens', usage.inputTokens);
          }
          if (usage.outputTokens !== undefined) {
            span.setAttribute('gen_ai.usage.output_tokens', usage.outputTokens);
          }
          if (usage.totalTokens !== undefined) {
            span.setAttribute('gen_ai.usage.total_tokens', usage.totalTokens);
          }
        }
        span.setStatus({ code: SpanStatusCode.OK });
        return value;
      } catch (error) {
        // Only the error kind is recorded: a message could echo patient data.
        const kind = error instanceof Error ? error.name : 'UnknownError';
        span.setAttribute('error.type', kind);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw error;
      } finally {
        span.end();
      }
    });
  }
}
