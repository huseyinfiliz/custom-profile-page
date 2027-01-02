<?php

namespace HuseyinFiliz\CustomProfilePage\Api\Resource;

use Flarum\Api\Context;
use Flarum\Api\Schema;

class ForumResourceFields
{
    /** @return list<Schema\Boolean> */
    public function __invoke(): array
    {
        return [
            Schema\Boolean::make('canEditOwnCustomPage')
                ->get(fn ($model, Context $context) => $context->getActor()->hasPermission('user.editOwnCustomPage')),
            Schema\Boolean::make('canViewCustomPage')
                ->get(fn ($model, Context $context) => $context->getActor()->hasPermission('user.viewCustomPage')),
            Schema\Boolean::make('canModerateCustomPage')
                ->get(fn ($model, Context $context) => $context->getActor()->hasPermission('user.moderateCustomPage')),
        ];
    }
}
