export interface JobQueuePublisher {
  publish(queue: string, payload: object): Promise<void>
  close(): Promise<void>
}
