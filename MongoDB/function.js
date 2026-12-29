require('../settings');
const {
   User
} = require('./schema');

async function addUser(username, email, password, apikey) {
   let obj = {
      username,
      email,
      password,
      apikey,
      defaultKey: apikey,
      limit: limitCount
   };
   User.create(obj);
}
module.exports.addUser = addUser

// Owner = akun dengan email ownerEmail: limit tak terbatas dan otomatis VIP
const isOwnerEmail = (email) => !!(global.ownerEmail && email === global.ownerEmail);
module.exports.isOwnerEmail = isOwnerEmail

async function limitAdd(apikey) {
   let key = await User.findOne({
      apikey: apikey
   });
   if (!key || isOwnerEmail(key.email)) return;
   let min = key.limit - 1;
   User.updateOne({
      apikey: apikey
   }, {
      limit: min
   }, function (err, res) {
      if (err) throw err;
   })
}

module.exports.limitAdd = limitAdd

async function checkEmail(email){
   let x = await User.findOne({
      email: email
   });
   if (x !== null) {
      return x.email;
   } else {
      return false;
   }
}

module.exports.checkEmail = checkEmail;

async function checkUsername(username) {
   let users = await User.findOne({
      username: username
   });
   if (users !== null) {
      return users.username;
   } else {
      return false;
   }
}
module.exports.checkUsername = checkUsername;

async function cekKey(apikey) {
   let db = await User.findOne({
      apikey: apikey
   });
   if (db === null || db.banned) {
      return false;
   } else {
      return db.apikey;
   }
}
module.exports.cekKey = cekKey;

async function resetAllLimit() {
   const now = new Date();
   await User.updateMany({ $or: [{ vipPermanent: true }, { vipUntil: { $gt: now } }] }, { limit: limitVip });
   await User.updateMany({
      vipPermanent: { $ne: true },
      $or: [{ vipUntil: null }, { vipUntil: { $lte: now } }]
   }, { limit: limitCount });
}
module.exports.resetAllLimit = resetAllLimit;

async function isLimit(apikey) {
        let key = await User.findOne({apikey: apikey});
        if (isOwnerEmail(key.email)) return false;
        if (key.limit <= 0){
            return true;
        } else {
            return false;
        }
    }
module.exports.isLimit = isLimit;

async function checkLimit(apikey) {
        let key = await User.findOne({apikey: apikey});
        return isOwnerEmail(key.email) ? 'Unlimited' : key.limit;
    }
module.exports.checkLimit = checkLimit;

async function getApikey(id) {
        let users = await User.findOne({_id: id});
        return {apikey: users.apikey, username: users.username, limit: isOwnerEmail(users.email) ? 'Unlimited' : users.limit};
    }
module.exports.getApikey = getApikey;