import app from 'flarum/forum/app';
import CustomProfilePage from './models/CustomProfilePage';
import addUserProfilePage from './addUserProfilePage';

app.initializers.add(
  'huseyinfiliz/custom-profile-page',
  () => {
    app.store.models['custom-profile-pages'] = CustomProfilePage;

    addUserProfilePage();
  },
  10
);
