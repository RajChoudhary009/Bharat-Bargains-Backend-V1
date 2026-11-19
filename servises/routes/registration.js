const express = require('express');
const route = express.Router();

const registration = require('../controllers/registrationController')
const varifyUserToken = require('../middleware/varifyUserToken');

route.post('/api/login', registration.login);
route.post('/api/logedin/user', varifyUserToken, registration.logedinUser)
route.patch('/api/update/profile', varifyUserToken, registration.updateUser)

module.exports = route

