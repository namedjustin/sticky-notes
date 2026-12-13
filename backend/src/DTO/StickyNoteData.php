<?php

declare(strict_types=1);

namespace App\DTO;

final readonly class StickyNoteData
{
    public function __construct(
        public string $workspaceId,
        public string $content,
        public int $x,
        public int $y,
        public int $width,
        public int $height,
    ) {}
}
