require('../settings');
const mongoose = require('mongoose');

function connectMongoDb() {
    mongoose.connect(MONGO_DB_URI, { 
      useNewUrlParser: true, 
      useUnifiedTopology: true
    });
    const db = mongoose.connection;
    db.on('error', console.error.bind(console, 'connection error:'));
    db.once('open', () => {
      console.log('Succes connect to MONGODB ✅');
      require('./schema').User.updateOne(
        { email: ownerEmail },
        { vipPermanent: true, vipUntil: null }
      ).exec();
    });
};

module.exports.connectMongoDb = connectMongoDb;