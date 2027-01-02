import app from 'flarum/forum/app';
import addUserProfilePage from './addUserProfilePage';

export { default as extend } from './extend';

app.initializers.add(
  'huseyinfiliz/custom-profile-page',
  () => {
    addUserProfilePage();
  },
  10
);
