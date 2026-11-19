const registration = require('../models/registration');
const jwt = require('jsonwebtoken');
const fast2sms = require('fast-two-sms');

// Token expiry
const expiresDate = "30d";

// Generate OTP verification token
const generateJWT = (mobile_num, otp) => {
  const payload = { mobile_num, otp };
  const secretKey = process.env.JWT_SECRET;
  const token = jwt.sign(payload, secretKey, { expiresIn: expiresDate });
  return token
};

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Fast2SMS API Key
const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY;

// Send OTP
const sendOTP = async (mobile_num, otp) => {
  const message = `Your OTP for registration is: ${otp};`
  const response = await fast2sms.sendMessage({ authorization: FAST2SMS_API_KEY, message, numbers: [mobile_num] });
  return response;
};


const login = async (req, res) => {
  const mobile_num = req.body.mobile_num;

  console.log("num", mobile_num);

  try {
    if (!mobile_num) {
      return res.status(400).json({
        success: false,
        message: "Mobile number is required"
      });
    }

    // Check existing user
    let existingUser = await registration.findOne({ where: { mobile_num } });

    let userId;

    // Create new user if not exists
    if (!existingUser) {
      const newExistUser = await registration.create({
        name: 'GUEST',
        mobile_num,
        email: null,
        gender: null,
        dob: null
      });

      userId = newExistUser.user_id;
    } else {
      userId = existingUser.user_id;
    }

    // Generate OTP
    const otp = generateOTP();

    // Generate OTP verification token
    const token = generateJWT(mobile_num, otp);

    // Send OTP
    const smsResponse = await sendOTP(mobile_num, otp);

    if (!smsResponse) {
      return res.status(500).json({
        success: false,
        message: "Failed to send OTP via SMS"
      });
    }

    console.log("OTP is successfully sent");

    // Generate user token
    const payload = {
      user_id: userId,
      mobile_num
    };

    const user_token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: expiresDate });

    return res.status(200).json({
      otp,
      token,
      user_token,
      status: 'true'
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

const logedinUser = async (req, res) => {
  try {
    const user_id = req.user.user_id;

    const user = await registration.findOne({ where: { user_id } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found!"
      });
    }

    return res.status(200).json({
      success: true,
      message: "User fetched successfully!",
      user
    });

  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

const updateUser = async (req, res) => {
  try {
    const user_id = req.user.user_id;
    const { name, email, gender, dob } = req.body;

    const user = await registration.findOne({ where: { user_id } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found!"
      });
    }

    // Update user details
    user.name = name || user.name;
    user.email = email || user.email;
    user.gender = gender || user.gender;
    user.dob = dob || user.dob;

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User updated successfully!",
      user
    });

  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
}

module.exports = { login, logedinUser, updateUser };
