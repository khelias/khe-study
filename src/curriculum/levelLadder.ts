/** The last stage a level has reached, of stages in rising order; none below the first. */
export const stageAt = <T extends { fromLevel: number }>(
  stages: readonly T[],
  level: number,
): T | undefined => stages.filter(({ fromLevel }) => fromLevel <= level).pop();
