const fs = require('fs')

global.creator = 'Bang Toib'// yourname
global.MONGO_DB_URI = "mongodb://skyavent803:MhZcGscpSrEZsUeA@ac-hb4r7p9-shard-00-00.csjyaht.mongodb.net:27017,ac-hb4r7p9-shard-00-01.csjyaht.mongodb.net:27017,ac-hb4r7p9-shard-00-02.csjyaht.mongodb.net:27017/restapi?ssl=true&replicaSet=atlas-lzyf70-shard-0&authSource=admin&retryWrites=true&w=majority"
global.MONGO_DB_URII = "mongodb+srv://skyavent803:MhZcGscpSrEZsUeA@cluster0.csjyaht.mongodb.net/restapi?retryWrites=true&w=majority" //database mongodb 
global.ACTIVATION_TOKEN_SECRET = "-@Pqnap+@(/1jAPPnew/@10" //isi apa aja bebas
global.your_email = "anjai@gmail.com" //email
global.email_password = "123" //application password email
global.limitCount = 10000 // limit harian user biasa
global.limitVip = 50000 // limit harian VIP (belum dipakai)
global.ownerEmail = "anjai@gmail.com" // email akun Owner (bisa buka menu Owner di /beranda)
global.YUOR_PORT = 8000
global.loghandler = {
	noapikey:{
		status: 403,
        message: 'Input parameter apikey',
        creator: `${creator}`,
        result: "error"
    },
    error: {
        status: 503,
        message: 'Service Unavaible, Sedang dalam perbaikan',
        creator: `${creator}`
    },
    apikey: {
    	status: 403,
    	message: 'Forbiden, Invalid apikey',
    	creator: `${creator}`
    },
    noturl: {
    	status: 403,
    	message: 'Forbiden, Invlid url, masukkan parameter url',
    	creator: `${creator}`,
    }
}
let file = require.resolve(__filename)
fs.watchFile(file, () => {
	fs.unwatchFile(file)
	console.log(`Update'${__filename}'`)
	delete require.cache[file]
	require(file)
})
