export function isWorkflowInstanceNotFound(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error);
  // Worker のバインディングで観測した形式では、先頭の識別子に空白と説明が続く。
  return (
    message === 'instance.not_found' ||
    message.endsWith('.instance.not_found') ||
    message.startsWith('(instance.not_found) ')
  );
}
