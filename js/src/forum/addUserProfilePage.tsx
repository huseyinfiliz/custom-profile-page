import { extend } from 'flarum/common/extend';
import app from 'flarum/forum/app';
import UserPage from 'flarum/forum/components/UserPage';
import UserPageResolver from 'flarum/forum/resolvers/UserPageResolver';
import LinkButton from 'flarum/common/components/LinkButton';
import CustomProfilePageComponent from './pages/CustomProfilePage';

export default function addUserProfilePage() {
  // Register the route before mounting so app.forum attributes are available.
  app.beforeMount(() => {
    const rawSlug = app.forum.attribute<string>('huseyinfiliz-custom-profile-page.url_slug') || 'customPage';
    const urlSlug = rawSlug.replace(/^\/+|\/+$/g, '') || 'customPage';

    app.routes['user.customPage'] = {
      path: `/u/:username/${urlSlug}`,
      component: CustomProfilePageComponent,
      resolverClass: UserPageResolver,
    };
  });

  // Add the custom page link to the user profile navigation.
  extend(UserPage.prototype, 'navItems', function (items) {
    const user = this.user;
    if (!user) return;

    const canView = app.forum?.attribute<boolean>('canViewCustomPage');
    const canEdit = app.session.user?.id() === user.id() && app.forum?.attribute<boolean>('canEditOwnCustomPage');

    if (!canView && !canEdit && !app.forum?.attribute<boolean>('canModerateCustomPage')) {
      return;
    }

    const tabTitle = app.forum?.attribute<string>('huseyinfiliz-custom-profile-page.tab_title') || 'Custom Page';
    const tabIcon = app.forum?.attribute<string>('huseyinfiliz-custom-profile-page.tab_icon') || 'fas fa-file-alt';

    items.add(
      'customPageLink',
      LinkButton.component(
        {
          href: app.route('user.customPage', { username: user.slug() }),
          name: 'custompage',
          icon: tabIcon,
        },
        tabTitle
      ),
      85
    );
  });
}
