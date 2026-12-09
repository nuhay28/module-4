import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest();
    const res = ctx.getResponse();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'string' ? body : ((body as any).message ?? exception.message);
    } else {
      // internal details are logged, never sent to the client
      this.logger.error(
        `${req.requestId} ${exception instanceof Error ? exception.stack : String(exception)}`,
      );
    }

    if (typeof message === 'string') message = message.replace(/^ThrottlerException: /, '');

    res.status(statusCode).json({
      statusCode,
      message,
      requestId: req.requestId,
      timestamp: new Date().toISOString(),
    });
  }
}
