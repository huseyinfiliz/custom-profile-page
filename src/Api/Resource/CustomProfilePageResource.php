<?php

namespace HuseyinFiliz\CustomProfilePage\Api\Resource;

use Flarum\Api\Context;
use Flarum\Api\Endpoint;
use Flarum\Api\Resource;
use Flarum\Api\Schema;
use Flarum\Api\Sort\SortColumn;
use HuseyinFiliz\CustomProfilePage\CustomProfilePage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Arr;
use Tobyz\JsonApiServer\Context as OriginalContext;

/**
 * @extends Resource\AbstractDatabaseResource<CustomProfilePage>
 */
class CustomProfilePageResource extends Resource\AbstractDatabaseResource
{
    public function type(): string
    {
        return 'custom-profile-pages';
    }

    public function model(): string
    {
        return CustomProfilePage::class;
    }

    public function scope(Builder $query, OriginalContext $context): void
    {
        $actor = $context->getActor();
        $query->whereVisibleTo($actor);
    }

    public function endpoints(): array
    {
        return [
            Endpoint\Index::make()
                ->paginate()
                ->eagerLoad(['user']),
            Endpoint\Show::make()
                ->can('view')
                ->eagerLoad(['user']),
            Endpoint\Create::make()
                ->authenticated()
                ->before(function (Context $context) {
                    $actor = $context->getActor();
                    $attributes = Arr::get((array) $context->body(), 'data.attributes', []);

                    if (is_array($attributes) && array_key_exists('userId', $attributes)) {
                        $raw = $attributes['userId'];
                        $targetUserId = (is_int($raw) || (is_string($raw) && ctype_digit($raw))) ? (int) $raw : 0;
                    } else {
                        $targetUserId = $actor->id;
                    }

                    $probe = new CustomProfilePage();
                    $probe->user_id = $targetUserId;
                    $actor->assertCan('create', $probe);
                })
                ->eagerLoad(['user']),
            Endpoint\Update::make()
                ->can('update')
                ->eagerLoad(['user']),
            Endpoint\Delete::make()
                ->can('delete'),
        ];
    }

    public function fields(): array
    {
        return [
            Schema\Integer::make('userId')
                ->property('user_id')
                ->writableOnCreate()
                ->default(fn (OriginalContext $context) => $context->getActor()->id)
                ->requiredOnCreate()
                ->rule('exists:users,id')
                ->unique('custom_profile_pages', 'user_id'),
            Schema\Str::make('content')
                ->nullable()
                ->writable()
                ->rule('max:65535'),
            Schema\Str::make('contentHtml')
                ->get(fn (CustomProfilePage $page) => $page->content_html),
            Schema\DateTime::make('createdAt')
                ->property('created_at'),
            Schema\DateTime::make('updatedAt')
                ->property('updated_at'),

            Schema\Relationship\ToOne::make('user')
                ->type('users')
                ->includable(),
        ];
    }

    public function sorts(): array
    {
        return [
            SortColumn::make('updatedAt')->column('updated_at'),
            SortColumn::make('createdAt')->column('created_at'),
        ];
    }

    public function create(object $model, OriginalContext $context): object
    {
        $context->getActor()->assertCan('create', $model);

        return parent::create($model, $context);
    }
}
