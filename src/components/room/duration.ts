/** « 2,4 s », for times measured by the server: a tenth at least, since nobody answers in no time. */
export const duration = (seconds: number): string =>
  `${Math.max(0.1, seconds).toLocaleString("fr", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0s`;
