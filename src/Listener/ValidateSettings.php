<?php

namespace HuseyinFiliz\CustomProfilePage\Listener;

use Flarum\Foundation\ValidationException;
use Flarum\Locale\TranslatorInterface;
use Flarum\Settings\Event\Saving;

class ValidateSettings
{
    private const RESERVED_SLUGS = ['posts', 'discussions', 'security'];

    private const ALLOWED_FORMATS = ['markdown', 'html', 'text'];

    public function __construct(
        protected TranslatorInterface $translator
    ) {
    }

    public function handle(Saving $event): void
    {
        if (array_key_exists('huseyinfiliz-custom-profile-page.url_slug', $event->settings)) {
            $rawSlug = $event->settings['huseyinfiliz-custom-profile-page.url_slug'];

            if ($rawSlug !== null && $rawSlug !== '') {
                if (! is_string($rawSlug) || strlen($rawSlug) > 64 || ! preg_match('/^[A-Za-z0-9_-]+$/', $rawSlug)) {
                    throw new ValidationException([
                        'huseyinfiliz-custom-profile-page.url_slug' => $this->translator->trans(
                            'huseyinfiliz-custom-profile-page.admin.settings.url_slug_invalid'
                        ),
                    ]);
                }

                if (in_array(strtolower($rawSlug), self::RESERVED_SLUGS, true)) {
                    throw new ValidationException([
                        'huseyinfiliz-custom-profile-page.url_slug' => $this->translator->trans(
                            'huseyinfiliz-custom-profile-page.admin.settings.url_slug_reserved'
                        ),
                    ]);
                }
            }
        }

        if (array_key_exists('huseyinfiliz-custom-profile-page.content_format', $event->settings)) {
            $format = $event->settings['huseyinfiliz-custom-profile-page.content_format'];

            if (! is_string($format) || ! in_array($format, self::ALLOWED_FORMATS, true)) {
                throw new ValidationException([
                    'huseyinfiliz-custom-profile-page.content_format' => $this->translator->trans(
                        'huseyinfiliz-custom-profile-page.admin.settings.content_format_invalid'
                    ),
                ]);
            }
        }
    }
}
