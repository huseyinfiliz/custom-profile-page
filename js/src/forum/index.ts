import app from 'flarum/forum/app';
import addUserProfilePage from './addUserProfilePage';

app.initializers.add(
  'huseyinfiliz/custom-profile-page',
  () => {
    addUserProfilePage();
  },
  10
);
