require("../settings");
const express = require('express');
const router = express.Router();
const passport = require('passport'),
   jwt = require('jsonwebtoken');

const {
   createActivationToken,
   getHashedPassword,
   randomText
} = require('../lib/functions');
const {
   checkEmail,
   checkUsername,
   addUser
} = require('../MongoDB/function');
const {
   notAuthenticated
} = require('../lib/auth');
const sendEmail = require('../lib/email');

router.get('/login', notAuthenticated, (req, res) => {
   res.render('login', {
      layout: 'login'
   });
});

router.post('/login', async (req, res, next) => {
   passport.authenticate('local', {
      successRedirect: '/beranda',
      failureRedirect: '/users/login',
      failureFlash: `<div class="alert alert-danger">
                  <button type="button" aria-hidden="true" class="close" data-dismiss="alert" aria-label="Close">
                    <i class="tim-icons icon-simple-remove"></i>
                  </button>
                  <span><b>Username or password not found</span>
                </div>`,
   })(req, res, next);
});
//Verifikasi email
router.get('/activation/', async (req, res) => {
   let id = req.query.id;
   if (!id || typeof id !== 'string') {
      req.flash('error_msg', "Invalid activation token")
      return res.redirect("/users/signup");
   }

   await jwt.verify(id, ACTIVATION_TOKEN_SECRET, async (err, user) => {
      if (err) {
         req.flash('error_msg', "Invalid activation token")
         res.redirect("/users/signup");
      } else {
         const {
            apikey,
            username,
            email,
            password
         } = user
         let checking = await checkUsername(username);
         let checkingEmail = await checkEmail(email);
         if (checking) {
            req.flash('error_msg', "Sorry. A user with that username already exists. Please use another username!")
            res.redirect("/users/signup");
         } else if (checkingEmail) {
            req.flash('error_msg', "Sorry. A user with that email address already exists. Please use another email!")
            res.redirect("/users/signup");
         } else {
            await addUser(username, email, password, apikey);
            req.flash('success_msg', "Sign up successful. Please login to use our service.")
            res.redirect("/users/login");
         }
      }
   });
});
router.get('/signup', notAuthenticated, (req, res) => {
   res.render('signup', {
      layout: 'signup'
   });
});

router.post('/signup', async (req, res) => {
   try {
      let {
         email,
         username,
         pass,
         pass2
      } = req.body;
      if ([email, username, pass, pass2].some((v) => typeof v !== 'string' || !v.trim())) {
         req.flash('error_msg', 'Semua kolom wajib diisi');
         return res.redirect('/users/signup');
      }
      if (pass.length < 6 || pass2.length < 6) {
         req.flash('error_msg', 'Password must contain at least 6 characters');
         return res.redirect('/users/signup');
      }
      if (pass === pass2) {
         let checking = await checkUsername(username);
         let checkingEmail = await checkEmail(email);
         if (checkingEmail) {
            req.flash('error_msg', 'A user with the same Email already exists');
            return res.redirect('/users/signup');
         }
         if (checking) {
            req.flash('error_msg', 'A user with the same Username already exists');
            return res.redirect('/users/signup');
         } else {
            let hashedPassword = getHashedPassword(pass);
            let apikey = randomText(10);
            const newUser = {
               apikey,
               username: username,
               email,
               password: hashedPassword
            }
            const activationToken = createActivationToken(newUser)
            const url = `${req.protocol}://${req.get('host')}/users/activation?id=${activationToken}`
            try {
               await sendEmail.inboxGmailRegist(email, url);
            } catch (e) {
               console.log('Gagal kirim email verifikasi:', e.message);
               req.flash('error_msg', 'Email verifikasi gagal dikirim, hubungi admin');
               return res.redirect('/users/signup');
            }
            req.flash('success_msg', 'You are now registered, please check your email to verify your account');
            return res.redirect('/users/login');
         }
      } else {
         req.flash('error_msg', 'Password and Password confirmation are not the same');
         return res.redirect('/users/signup');
      }
   } catch (err) {
      console.log(err);
      req.flash('error_msg', 'Terjadi kesalahan, coba lagi');
      res.redirect('/users/signup');
   }
})

router.get('/logout', (req, res) => {
   req.logout();
   req.flash('success_msg', 'logout success');
   res.redirect('/users/login');
});

module.exports = router;