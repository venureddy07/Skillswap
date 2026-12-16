export const IS_DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

export class DemoServiceError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = 'DemoServiceError';
    this.status = status;
  }
}
