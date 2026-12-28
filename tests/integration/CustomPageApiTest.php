<?php

namespace HuseyinFiliz\CustomProfilePage\Tests\Integration;

use Flarum\Testing\integration\RetrievesAuthorizedUsers;
use Flarum\Testing\integration\TestCase;
use Flarum\User\User;
use PHPUnit\Framework\Attributes\DataProvider;

class CustomPageApiTest extends TestCase
{
    use RetrievesAuthorizedUsers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->extension('huseyinfiliz-custom-profile-page');
        $this->prepareDatabase([
            User::class => [
                $this->normalUser(),
                array_merge($this->normalUser(), ['id' => 3, 'username' => 'other', 'email' => 'other@machine.local']),
                array_merge($this->normalUser(), ['id' => 4, 'username' => 'moderator', 'email' => 'mod@machine.local']),
            ],
            'group_user' => [
                ['user_id' => 1, 'group_id' => 1],
                ['user_id' => 4, 'group_id' => 4],
            ],
            'custom_profile_pages' => [
                ['id' => 1, 'user_id' => 3, 'content' => 'Existing page', 'created_at' => '2026-01-01 00:00:00', 'updated_at' => '2026-01-01 00:00:00'],
            ],
        ]);
    }

    private function callApi(string $method, string $path, ?int $actor = null, array $attributes = [], ?string $id = null)
    {
        $options = $actor === null ? [] : ['authenticatedAs' => $actor];
        $request = $this->request($method, '/api'.parse_url($path, PHP_URL_PATH), $options)->withAttribute('bypassCsrfToken', true);
        parse_str(parse_url($path, PHP_URL_QUERY) ?? '', $query);
        $request = $request->withQueryParams($query);
        if ($method !== 'GET' && $method !== 'DELETE') {
            $data = ['type' => 'custom-profile-pages', 'attributes' => $attributes];
            if ($id !== null) {
                $data['id'] = $id;
            }
            $request = $this->requestWithJsonBody($request, ['data' => $data]);
        }

        return $this->send($request);
    }

    public static function createCases(): array
    {
        return [
            'owner implicit' => [2, [], 201],
            'owner explicit' => [2, ['userId' => 2], 201],
            'other user' => [3, ['userId' => 2], 403],
            'moderator' => [4, ['userId' => 2], 201],
            'guest' => [null, ['userId' => 2], 401],
        ];
    }

    #[DataProvider('createCases')]
    public function test_create_authorizes_the_target_owner(?int $actor, array $attributes, int $status): void
    {
        $response = $this->callApi('POST', '/custom-profile-pages', $actor, $attributes + ['content' => 'Created']);
        $this->assertSame($status, $response->getStatusCode(), (string) $response->getBody());
        if ($status === 201) {
            $body = json_decode((string) $response->getBody(), true);
            $this->assertSame(2, $body['data']['attributes']['userId']);
            $this->assertSame('Created', $body['data']['attributes']['content']);
        }
    }

    public function test_unauthorized_create_fails_before_validation(): void
    {
        foreach ([3, 999] as $targetUserId) {
            $response = $this->callApi('POST', '/custom-profile-pages', 2, ['userId' => $targetUserId, 'content' => 'Denied']);
            $this->assertSame(403, $response->getStatusCode(), (string) $response->getBody());
        }
    }

    public function test_legacy_custom_page_routes_are_removed(): void
    {
        foreach (['GET', 'POST', 'PATCH'] as $method) {
            $response = $this->callApi($method, '/users/3/custom-page', 1, ['content' => 'Legacy']);
            $this->assertContains($response->getStatusCode(), [404, 405], (string) $response->getBody());
        }
    }

    public static function updateCases(): array
    {
        return [
            'owner' => [3, 200],
            'other user' => [2, 403],
            'moderator' => [4, 200],
            'guest' => [null, 403],
        ];
    }

    #[DataProvider('updateCases')]
    public function test_update_checks_ownership(?int $actor, int $status): void
    {
        $response = $this->callApi('PATCH', '/custom-profile-pages/1', $actor, ['content' => 'Updated'], '1');
        $this->assertSame($status, $response->getStatusCode(), (string) $response->getBody());
        $this->assertSame($status === 200 ? 'Updated' : 'Existing page', $this->database()->table('custom_profile_pages')->where('id', 1)->value('content'));
    }

    public function test_guests_can_view_through_resource_and_relationship_includes(): void
    {
        foreach (['/custom-profile-pages/1', '/custom-profile-pages', '/custom-profile-pages?filter[user]=3', '/users/3?include=customPage'] as $path) {
            $response = $this->callApi('GET', $path);
            $this->assertSame(200, $response->getStatusCode(), (string) $response->getBody());
            $this->assertStringContainsString('Existing page', (string) $response->getBody());
        }
    }

    public function test_user_without_a_page_returns_empty_list(): void
    {
        foreach ([null, 2, 4] as $actor) {
            $response = $this->callApi('GET', '/custom-profile-pages?filter[user]=2', $actor);
            $this->assertSame(200, $response->getStatusCode(), (string) $response->getBody());
            $this->assertSame([], json_decode((string) $response->getBody(), true)['data']);
        }
        $this->assertFalse($this->database()->table('custom_profile_pages')->where('user_id', 2)->exists());
    }

    public function test_missing_view_permission_scopes_lists_and_includes(): void
    {
        $this->database()->table('group_permission')->where('permission', 'user.viewCustomPage')->delete();
        $this->assertSame(404, $this->callApi('GET', '/custom-profile-pages/1')->getStatusCode());
        foreach (['/custom-profile-pages', '/custom-profile-pages?filter[user]=3', '/users/3?include=customPage'] as $path) {
            $response = $this->callApi('GET', $path);
            $this->assertSame(200, $response->getStatusCode());
            $this->assertStringNotContainsString('Existing page', (string) $response->getBody());
        }
    }

    public function test_private_forum_content_is_not_exposed_to_guests(): void
    {
        $this->database()->table('group_permission')->where('permission', 'viewForum')->where('group_id', 2)->delete();
        foreach (['/custom-profile-pages/1', '/custom-profile-pages', '/custom-profile-pages?filter[user]=3', '/users/3?include=customPage'] as $path) {
            $response = $this->callApi('GET', $path);
            $this->assertStringNotContainsString('Existing page', (string) $response->getBody());
        }
    }

    public function test_moderation_without_general_view_permission_is_consistent(): void
    {
        $this->database()->table('group_permission')->where('permission', 'user.viewCustomPage')->delete();
        foreach (['/custom-profile-pages/1', '/custom-profile-pages', '/custom-profile-pages?filter[user]=3', '/users/3?include=customPage'] as $path) {
            $response = $this->callApi('GET', $path, 4);
            $this->assertSame(200, $response->getStatusCode(), (string) $response->getBody());
            $this->assertStringContainsString('Existing page', (string) $response->getBody());
        }
    }

    public function test_revoked_edit_permission_prevents_creation(): void
    {
        $this->database()->table('group_permission')->where('permission', 'user.editOwnCustomPage')->delete();
        $this->assertSame(403, $this->callApi('POST', '/custom-profile-pages', 2, ['content' => 'Denied'])->getStatusCode());
    }

    public function test_duplicate_pages_and_missing_users_return_controlled_errors(): void
    {
        $response = $this->callApi('POST', '/custom-profile-pages', 1, ['userId' => 3, 'content' => 'Duplicate']);
        $this->assertSame(422, $response->getStatusCode(), (string) $response->getBody());
        $this->assertSame(422, $this->callApi('POST', '/custom-profile-pages', 1, ['userId' => 999])->getStatusCode());
    }

    public function test_invalid_content_is_rejected(): void
    {
        foreach ([['nested'], str_repeat('x', 65536)] as $content) {
            $response = $this->callApi('POST', '/custom-profile-pages', 2, ['content' => $content]);
            $this->assertSame(422, $response->getStatusCode(), (string) $response->getBody());
        }
    }

    public function test_ownership_cannot_be_reassigned(): void
    {
        $response = $this->callApi('PATCH', '/custom-profile-pages/1', 3, ['userId' => 2], '1');
        $this->assertSame(403, $response->getStatusCode(), (string) $response->getBody());
        $this->assertSame(3, (int) $this->database()->table('custom_profile_pages')->where('id', 1)->value('user_id'));
    }

    public function test_upgrade_does_not_restore_revoked_permissions(): void
    {
        $this->database()->table('group_permission')->where('permission', 'like', '%CustomPage')->delete();
        $migration = require __DIR__.'/../../migrations/2025_01_01_000000_create_custom_profile_pages_table.php';
        $migration['up']($this->database()->getSchemaBuilder());
        $this->assertSame(0, $this->database()->table('group_permission')->where('permission', 'like', '%CustomPage')->count());
    }

    public function test_owner_can_read_without_general_view_permission(): void
    {
        $this->database()->table('group_permission')->where('permission', 'user.viewCustomPage')->delete();
        foreach (['/custom-profile-pages/1', '/custom-profile-pages?filter[user]=3'] as $path) {
            $this->assertSame(200, $this->callApi('GET', $path, 3)->getStatusCode());
        }
    }

    public function test_user_filter_scopes_the_resource_list(): void
    {
        $response = $this->callApi('GET', '/custom-profile-pages?filter[user]=2');
        $this->assertSame(200, $response->getStatusCode());
        $this->assertSame([], json_decode((string) $response->getBody(), true)['data']);
    }

    public static function deleteCases(): array
    {
        return ['owner' => [3, 204], 'other' => [2, 403], 'moderator' => [4, 204], 'guest' => [null, 403]];
    }

    #[DataProvider('deleteCases')]
    public function test_delete_checks_ownership(?int $actor, int $status): void
    {
        $response = $this->callApi('DELETE', '/custom-profile-pages/1', $actor);
        $this->assertSame($status, $response->getStatusCode(), (string) $response->getBody());
        $this->assertSame($status !== 204, $this->database()->table('custom_profile_pages')->where('id', 1)->exists());
    }

    public static function validUrlSlugCases(): array
    {
        return [
            'hyphenated' => ['about-me'],
            'underscored' => ['bio_2'],
        ];
    }

    #[DataProvider('validUrlSlugCases')]
    public function test_settings_accepts_valid_url_slugs(string $slug): void
    {
        $request = $this->requestWithJsonBody(
            $this->request('POST', '/api/settings', ['authenticatedAs' => 1])->withAttribute('bypassCsrfToken', true),
            ['huseyinfiliz-custom-profile-page.url_slug' => $slug]
        );
        $response = $this->send($request);
        $this->assertSame(204, $response->getStatusCode(), (string) $response->getBody());
        $this->assertSame($slug, $this->database()->table('settings')->where('key', 'huseyinfiliz-custom-profile-page.url_slug')->value('value'));
    }

    public static function invalidUrlSlugCases(): array
    {
        return [
            'slash' => ['bad/slug'],
            'space' => ['has space'],
            'query char' => ['foo?bar'],
            'too long' => [str_repeat('a', 65)],
            'reserved posts' => ['posts'],
            'reserved discussions mixed case' => ['Discussions'],
            'reserved security' => ['security'],
        ];
    }

    #[DataProvider('invalidUrlSlugCases')]
    public function test_settings_rejects_invalid_and_reserved_url_slugs(string $slug): void
    {
        $request = $this->requestWithJsonBody(
            $this->request('POST', '/api/settings', ['authenticatedAs' => 1])->withAttribute('bypassCsrfToken', true),
            ['huseyinfiliz-custom-profile-page.url_slug' => $slug]
        );
        $response = $this->send($request);
        $this->assertSame(422, $response->getStatusCode(), (string) $response->getBody());
    }

    public function test_settings_empty_url_slug_resets_to_default(): void
    {
        $this->database()->table('settings')->updateOrInsert(
            ['key' => 'huseyinfiliz-custom-profile-page.url_slug'],
            ['value' => 'about-me']
        );

        $request = $this->requestWithJsonBody(
            $this->request('POST', '/api/settings', ['authenticatedAs' => 1])->withAttribute('bypassCsrfToken', true),
            ['huseyinfiliz-custom-profile-page.url_slug' => '']
        );
        $response = $this->send($request);
        $this->assertSame(204, $response->getStatusCode(), (string) $response->getBody());
        $this->assertFalse($this->database()->table('settings')->where('key', 'huseyinfiliz-custom-profile-page.url_slug')->exists());

        $forumResponse = $this->send($this->request('GET', '/api'));
        $this->assertSame(200, $forumResponse->getStatusCode());
        $forumData = json_decode((string) $forumResponse->getBody(), true);
        $this->assertSame('customPage', $forumData['data']['attributes']['huseyinfiliz-custom-profile-page.url_slug']);
    }

    public function test_settings_rejects_invalid_content_format(): void
    {
        $request = $this->requestWithJsonBody(
            $this->request('POST', '/api/settings', ['authenticatedAs' => 1])->withAttribute('bypassCsrfToken', true),
            ['huseyinfiliz-custom-profile-page.content_format' => 'bbcode']
        );
        $response = $this->send($request);
        $this->assertSame(422, $response->getStatusCode(), (string) $response->getBody());
    }
}
