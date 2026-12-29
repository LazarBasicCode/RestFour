const isOwnerUser = (req) =>
   !!(req.isAuthenticated() && global.ownerEmail && req.user.email === global.ownerEmail);

module.exports = {
   isOwnerUser,
   isAuthenticated: function (req, res, next) {
      if (req.isAuthenticated() && !req.user.banned) {
         return next();
      }
      req.flash('error_msg', 'Please login to start your session');
      res.redirect('/users/login');
   },
   isOwner: function (req, res, next) {
      if (isOwnerUser(req)) return next();
      res.status(403).send('Khusus Owner');
   },
   notAuthenticated: function (req, res, next) {
      if (!req.isAuthenticated()) {
         return next();
      }
      res.redirect('/beranda');
   }
};