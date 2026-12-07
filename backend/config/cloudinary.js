const cloudinary = require('cloudinary').v2;
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

const testCloudinaryConnection = async () => {
  try {
    const res = await cloudinary.api.ping();
    console.log('Cloudinary Connected Successfully!');
    console.log(`Cloud Name: ${cloudinary.config().cloud_name}`);
    console.log(`Status: ${res.status}`);
    return true;
  } catch (error) {
    console.error('Cloudinary Connection Error:', error.message);
    return false;
  }
};

module.exports = {
  cloudinary,
  testCloudinaryConnection,
};

