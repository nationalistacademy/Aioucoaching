<?php
declare(strict_types=1);

function course_files(): array
{
    return ['associate-degree', 'bs', 'bed'];
}

function courses_all(): array
{
    static $rows = null;
    if ($rows === null) {
        $rows = [];
        foreach (course_files() as $file) {
            $path = __DIR__ . '/courses/' . $file . '.json';
            $data = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
            foreach ($data as $row) {
                $row['course_code'] = (string) $row['course_code'];
                $row['title'] = (string) $row['title'];
                $row['programme_code'] = (string) $row['programme_code'];
                $row['semester'] = $row['semester'] === null ? null : (int) $row['semester'];
                $row['source_url'] = (string) $row['source_url'];
                $row['checked_on'] = (string) $row['checked_on'];
                $row['book_url'] = (string) ($row['book_url'] ?? '');
                $row['dataset'] = $file;
                $rows[] = $row;
            }
        }
    }
    return $rows;
}

function courses_for_programme(string $code): array
{
    return array_values(array_filter(
        courses_all(),
        static fn (array $row): bool => $row['programme_code'] === $code
    ));
}

function programme_has_courses(string $code): bool
{
    static $codes = null;
    if ($codes === null) {
        $codes = array_fill_keys(array_column(courses_all(), 'programme_code'), true);
    }
    return isset($codes[$code]);
}

function course_rows_by_semester(array $rows): array
{
    $groups = [];
    foreach ($rows as $row) {
        $key = $row['semester'] === null ? 'none' : (string) $row['semester'];
        $groups[$key][] = $row;
    }
    uksort($groups, static function (string $a, string $b): int {
        if ($a === 'none') {
            return 1;
        }
        if ($b === 'none') {
            return -1;
        }
        return (int) $a <=> (int) $b;
    });
    return $groups;
}

function semester_label(?int $semester): string
{
    return $semester === null ? 'Semester not printed (cluster and specialisation pools)' : 'Semester ' . $semester;
}

function course_source_urls(array $rows): array
{
    return array_values(array_unique(array_column($rows, 'source_url')));
}

function course_checked_on(array $rows): array
{
    $dates = array_values(array_unique(array_column($rows, 'checked_on')));
    sort($dates);
    return $dates;
}
