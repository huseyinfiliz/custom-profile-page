<?php

namespace HuseyinFiliz\CustomProfilePage\Access;

use Flarum\User\Access\AbstractPolicy;
use Flarum\User\User;
use HuseyinFiliz\CustomProfilePage\CustomProfilePage;

class CustomProfilePagePolicy extends AbstractPolicy
{
    /**
     * Check whether the actor can view a custom profile page.
     */
    public function view(User $actor, CustomProfilePage $page): string
    {
        if (! $actor->can('viewForum')) {
            return $this->deny();
        }

        if ($actor->hasPermission('user.viewCustomPage') || $actor->hasPermission('user.moderateCustomPage')) {
            return $this->allow();
        }

        if ($actor->id && $actor->id === $page->user_id && $actor->hasPermission('user.editOwnCustomPage')) {
            return $this->allow();
        }

        return $this->deny();
    }

    /**
     * Check whether the actor can update a custom profile page.
     */
    public function update(User $actor, CustomProfilePage $page): string
    {
        if ($actor->hasPermission('user.moderateCustomPage')) {
            return $this->allow();
        }

        if ($actor->id && $actor->id === $page->user_id && $actor->hasPermission('user.editOwnCustomPage')) {
            return $this->allow();
        }

        return $this->deny();
    }

    /**
     * Check whether the actor can create a custom profile page.
     */
    public function create(User $actor, CustomProfilePage $page): string
    {
        if ($actor->hasPermission('user.moderateCustomPage')) {
            return $this->allow();
        }

        $userId = $page->user_id;

        if ($actor->id && $actor->id === $userId && $actor->hasPermission('user.editOwnCustomPage')) {
            return $this->allow();
        }

        return $this->deny();
    }

    /**
     * Check whether the actor can delete a custom profile page.
     */
    public function delete(User $actor, CustomProfilePage $page): string
    {
        if ($actor->hasPermission('user.moderateCustomPage')) {
            return $this->allow();
        }

        if ($actor->id && $actor->id === $page->user_id && $actor->hasPermission('user.editOwnCustomPage')) {
            return $this->allow();
        }

        return $this->deny();
    }
}
