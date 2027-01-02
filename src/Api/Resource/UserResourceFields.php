<?php

namespace HuseyinFiliz\CustomProfilePage\Api\Resource;

use Flarum\Api\Schema;

class UserResourceFields
{
    /** @return list<Schema\Relationship\ToOne> */
    public function __invoke(): array
    {
        return [
            Schema\Relationship\ToOne::make('customPage')
                ->type('custom-profile-pages')
                ->includable()
                ->nullable(),
        ];
    }
}
