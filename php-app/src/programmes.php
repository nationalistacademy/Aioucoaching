<?php
declare(strict_types=1);

function programme_data(): array
{
    static $data = null;
    if ($data === null) {
        $data = json_decode((string) file_get_contents(__DIR__ . '/programmes.json'), true, 512, JSON_THROW_ON_ERROR);
    }
    return $data;
}

function programme_source(): array
{
    return programme_data()['source'];
}

function programme_slug(string $text): string
{
    $text = strtolower($text);
    $text = str_replace(['&', '½'], [' and ', ' 1 2 '], $text);
    $text = preg_replace('/[^a-z0-9]+/', '-', $text);
    return trim((string) $text, '-');
}

function programmes_all(): array
{
    static $all = null;
    if ($all === null) {
        $all = [];
        foreach (programme_data()['levels'] as $level => $rows) {
            foreach ($rows as $row) {
                $row['level'] = $level;
                $all[] = $row;
            }
        }
    }
    return $all;
}

function programme_url(array $programme): string
{
    return '/programmes/' . programme_slug($programme['level']) . '/' . rawurlencode($programme['code']) . '/' . programme_slug($programme['name']);
}

function programmes_for(string $levelSlug, string $code): array
{
    return array_values(array_filter(
        programmes_all(),
        static fn (array $programme): bool => programme_slug($programme['level']) === $levelSlug && $programme['code'] === $code
    ));
}

function find_programme(string $levelSlug, string $code, string $slug): ?array
{
    foreach (programmes_for($levelSlug, $code) as $programme) {
        if (programme_slug($programme['name']) === $slug) {
            return $programme;
        }
    }
    return null;
}

function programme_checked_on_label(): string
{
    return (new DateTimeImmutable(programme_source()['checked_on']))->format('j F Y');
}
