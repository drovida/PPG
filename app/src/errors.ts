export class HttpError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Used whenever a caller may not learn whether a record exists in another organization. */
export const notFound = (): HttpError => new HttpError(404, 'not_found', 'Not found');
