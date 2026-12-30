<?php

namespace App\Services;

use DomainException;
use Symfony\Component\Process\Process;

class VideoProcessor
{
    private function run(array $args, int $seconds): string
    {
        $process = new Process($args);
        $process->setTimeout($seconds);
        $process->mustRun();

        return $process->getOutput();
    }

    public function inspect(string $path, bool $reel): int
    {
        $json = $this->run([config('video.probe'), '-v', 'error', '-protocol_whitelist', 'file', '-f', 'mov', '-show_entries', 'format=duration:stream=codec_type,width,height,duration', '-of', 'json', $path], 20);
        $probe = json_decode($json, true, flags: JSON_THROW_ON_ERROR);
        $duration = $probe['format']['duration'] ?? null;
        $videos = 0;
        if (! is_numeric($duration) || $duration <= 0) {
            throw new DomainException('Invalid duration.');
        }
        foreach ($probe['streams'] ?? [] as $stream) {
            if ($stream['codec_type'] === 'video') {
                $videos++;
                if (($stream['width'] ?? 0) < 2 || ($stream['height'] ?? 0) < 2 || $stream['width'] * $stream['height'] > 16777216) {
                    throw new DomainException('Invalid video size.');
                }
            }
            if (is_numeric($stream['duration'] ?? null)) {
                $duration = max($duration, $stream['duration']);
            }
        }
        if ($videos !== 1) {
            throw new DomainException('Select a single video.');
        }
        if ($reel && (float) $duration > 100.0) {
            throw new DomainException('Reels must be at most 100 seconds.');
        }

        return (int) ceil((float) $duration * 1000);
    }

    public function encode(string $input, string $output, string $thumbnail, bool $reel): int
    {
        // Validate the source, then enforce the reel limit on the encoded file.
        $duration = $this->inspect($input, false);
        $trim = $reel && $duration >= 100000 ? ['-t', '100', '-r', '30', '-fps_mode', 'cfr'] : [];
        $base = [config('video.encoder'), '-nostdin', '-v', 'error', '-y', '-protocol_whitelist', 'file', '-f', 'mov'];
        $this->run([...$base, '-i', $input, ...$trim, '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1', '-vf', "scale=w='min(1080,iw)':h='min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2", '-c:v', 'libx264', '-threads', '2', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', '-crf', '23', '-c:a', 'aac', '-movflags', '+faststart', $output], 480);
        $duration = $this->inspect($output, $reel);
        $this->run([...$base, '-i', $output, '-frames:v', '1', '-vf', 'scale=480:-2', $thumbnail], 25);
        if (! is_file($thumbnail) || ! filesize($thumbnail)) {
            throw new DomainException('Missing thumbnail.');
        }

        return $duration;
    }
}
