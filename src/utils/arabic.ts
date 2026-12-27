/**
 * Natural Arabic count helpers so UI copy never reads "1 وظائف" or "6 مهارة".
 */
export function formatJobsCount(count: number): string {
  if (count === 0) return 'لا توجد وظائف';
  if (count === 1) return 'وظيفة واحدة';
  if (count === 2) return 'وظيفتين';
  if (count >= 3 && count <= 10) return `${count} وظائف`;
  return `${count} وظيفة`;
}

export function formatSkillsCount(count: number): string {
  if (count === 0) return '0 مهارات';
  if (count === 1) return 'مهارة واحدة';
  if (count === 2) return 'مهارتان';
  if (count >= 3 && count <= 10) return `${count} مهارات`;
  return `${count} مهارة`;
}

export function formatDaysCount(count: number): string {
  if (count === 1) return 'يوم واحد';
  if (count === 2) return 'يومين';
  if (count >= 3 && count <= 10) return `${count} أيام`;
  return `${count} يوماً`;
}
