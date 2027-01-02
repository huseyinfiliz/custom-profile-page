import Extend from 'flarum/common/extenders';
import type IExtender from 'flarum/common/extenders/IExtender';
import UserPageResolver from 'flarum/forum/resolvers/UserPageResolver';

export default [
  {
    extend(app, extension) {
      // Extenders run before app.forum is populated.
      const forum = app.data.resources.find((resource) => resource.type === 'forums');
      const rawSlug = forum?.attributes?.['huseyinfiliz-custom-profile-page.url_slug'];
      const slug = (typeof rawSlug === 'string' && rawSlug.replace(/^\/+|\/+$/g, '')) || 'customPage';

      new Extend.Routes()
        .add('user.customPage', `/u/:username/${slug}`, () => import('./pages/CustomProfilePage'), UserPageResolver)
        .extend(app, extension);
    },
  },
] satisfies IExtender[];
