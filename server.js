/* NAME    : Tarang Patel  
   ID      : 146605209
   DATE    : 08 DECEMBER 2021
   PURPOSE : WEB 322 ASSIGNMENT 6 */
/* ********************************************************************** */


var HTTP_PORT = process.env.PORT || 8080;
var express = require("express");
var app = express();
const bodyparser = require("body-parser");
const handlebars = require("express-handlebars");
const seq = require("sequelize");
var formidable = require('formidable');
var fs = require('fs');
const clientSessions = require("client-sessions");
var bcrypt = require('bcryptjs');

app.use(bodyparser.urlencoded({ extended: false }));

app.set("view engine", ".hbs");
app.engine(".hbs", handlebars({
    layoutsDir: __dirname + '/views/layouts',
    extname: 'hbs',
    defaultLayout: 'main',
    helpers: {
        // https://stackoverflow.com/questions/34252817/handlebarsjs-check-if-a-string-is-equal-to-a-value
        equal(var1, var2, options) {
            return var1 == var2 ? options.fn(this) : options.inverse(this);
        }
    }
}));

// setting up static folder
app.use(express.static("static"));

const sequelize_ob = new seq(
    "d533345u63aqim",//DATABASE NAME
    "pqbjjthowldbzk",//USERNAME 
    "23673bc9104651ee63b2c8fc23060e7e2925175e6f6c79770a98d81622dfc2a4",//PASSWORD
    {
        host: "ec2-23-21-4-7.compute-1.amazonaws.com",
        dialect: "postgres",
        port: 5432,
        dialectOptions: { ssl: { rejectUnauthorized: false } }
    }
);

// Setup client-sessions
app.use(clientSessions({
    cookieName: "session", // this is the object name that will be added to 'req'
    secret: "Tarang_Patel_146605209_A6", // this should be a long un-guessable string.
    duration: 60 * 60 * 1000, // duration of the session in milliseconds (60 minutes)
    activeDuration: 1000 * 60 // the session will be extended by this many ms each request (1 minute)
}));

// Parse application/x-www-form-urlencoded
app.use(express.urlencoded({ extended: false }));

// **************************************************************************************

// Table Users
const users = sequelize_ob.define(
    "Users",
    {
        userId: {
            type: seq.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        name: seq.STRING,
        email: {
            type: seq.STRING,
            unique: true,
            allowNull: false
        },
        password: seq.STRING,
        role: seq.STRING
    }
);
// Table Order
const orders = sequelize_ob.define(
    "Orders",
    {
        order_Id: {
            type: seq.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        user_Email: {
            type: seq.STRING,
            allowNull: false
        },
        plan_Name: seq.STRING,
        plan_Price: seq.STRING
    }
);
// Table CUSTOMERS
const customers = sequelize_ob.define(
    "Customers",
    {
        customerId: {
            type: seq.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        name: seq.STRING,
        email:
        {
            type: seq.STRING,
            unique: true,
            allowNull: false
        },
        password: seq.STRING,
        city: seq.STRING,
        postal: seq.STRING,
        // address: seq.TEXT
    }
);
// **************************************************************************************
// Table DEALS
const DEALS = sequelize_ob.define(
    "deals",
    {
        Deal_Id: {
            type: seq.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        Deal_Name: seq.STRING,
        Deal_Price: seq.DOUBLE,
        Pop_Plan: seq.BOOLEAN,
        Deal_Logo: seq.BLOB
    }, {
    createdAt: false,
    updatedAt: false
}
);
// **************************************************************************************
// Table DESCRIPTION
const DESCRIPTION = sequelize_ob.define(
    "descriptions",
    {
        Description_Id: {
            type: seq.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        Deal_Id: {
            type: seq.INTEGER,
            primaryKey: true
        },
        Feature1: seq.STRING,
        Feature2: seq.STRING,
        Feature3: seq.STRING,
        Feature4: seq.STRING
    }, {
    createdAt: false,
    updatedAt: false
}
);
// **************************************************************************************
// middleware to check user is authenticated
function ensureLogin(req, res, next) {
    if (!req.session.name) {
      res.redirect("/login");
    } else {
      next();
    }
}

function ensureAdmin(req, res, next) {
    if (!req.session.name || req.session.role != 'ADMIN') {
      res.redirect("/login");
    } else {
      next();
    }
}

// middleware to add loggedin user details to response
app.use(function(req, res, next){
    if (req.session) {
        res.locals.session = req.session;
    }
    next();
});

// **************************************************************************************
// VALIDATION FOR LOGIN PAGE 
app.post("/login2", function (req, res) {
    const email = req.body.email;
    const password = req.body.password;

    let validData = {
        email: false,
        password: false,
        nullvalue: false,
        checkcredentials: false,
        validcredentials: false,
        info: {
            email: email
        }
    };
    // Validations
    if (email == "" || password == "") validData.nullvalue = true;
    else {
        if (/^[a-zA-Z0-9]*@[a-zA-Z]+.[a-z]+/.test(email) == false) validData.email = true;
        if (password.length != 8) validData.password = true;
    }

    if (validData.email == false && validData.password == false && validData.nullvalue == false) {
        customers.findAll({
            attributes: ["name", "email", "password"],
            where: { email: email }
        }).then((obj) => {
            let temp = obj.map(value => value.dataValues);
            if (temp.length != 0) {
                if (temp[0].email == email && temp[0].password == password) {
                    validData.info.name = temp[0].name;
                    res.render("index", { data: validData });
                    // res.redirect("/");
                }
                else {
                    validData.validcredentials = true;
                    res.render("login", { data: validData });
                }
            }
            else {
                validData.checkcredentials = true;
                res.render("login", { data: validData });
            }
        }, err => {
            console.log('error: ', err);
        })

    }
    else {
        res.render("login", { loginPage: true, data: validData });
    }
});

// **************************************************************************************


// **************************************************************************************

// CREATE_DEALS FORM 
app.get("/admin", ensureLogin, (req, res) => {
    res.render('admin', { adminPage: true });
});

// HANDLE CREATE_DEALS FORM DATA 
app.post("/admin", ensureLogin, ensureAdmin, function (req, res) {

    var form = new formidable.IncomingForm();
    form.parse(req, async function (err, fields, files) {
        if (err) {
            res.render('admin', { adminPage: true, submitError: true });
            return;
        }

        var data = fields;
        if (data.Pop_Plan) {
            data.Pop_Plan = true;
        } else {
            data.Pop_Plan = false;
        }
        if (files.logo && files.logo.size > 0) {
            var fileData = fs.readFileSync(files.logo.filepath);
            if (fileData) {
                var base64 = files.logo.mimetype + ';base64,' + fileData.toString('base64');
                data.Deal_Logo = base64;
            } else {
                data.Deal_Logo = null;
            }
        } else {
            data.Deal_Logo = null;
        }

        if (data.Pop_Plan) {
            DEALS.update({ Pop_Plan: false }, {
                where: {
                    Pop_Plan: true
                }
            }).then(updatedDeal => {
            }).catch(error => {
                console.log('Failed to update old pop deals: ', error);
            });
        }

        const dbDeal = await DEALS.create({
            Deal_Name: data.Deal_Name,
            Deal_Price: data.Deal_Price,
            Pop_Plan: data.Pop_Plan,
            Deal_Logo: data.Deal_Logo
        })

        if (!dbDeal.toJSON().Deal_Id) {
            res.render('admin', { adminPage: true, submitError: true });
            return;
        }

        DESCRIPTION.create({
            Deal_Id: dbDeal.toJSON().Deal_Id,
            Feature1: data.Feature1,
            Feature2: data.Feature2,
            Feature3: data.Feature3,
            Feature4: data.Feature4
        }).then((data) => {
            res.redirect('/');
        });
    });
});
// **************************************************************************************

// setup a 'route' to listen on the default url path
app.get("/", async (req, res) => {
    // res.sendFile(path.join(__dirname,"./static/HTML/index.html"));
    let valid = {};
    const popDeal = await DEALS.findOne({
        where: {
            Pop_Plan: true
        }
    });
    if (popDeal) {
        var f_data = popDeal.toJSON();

        if (f_data) {
            DESCRIPTION.findOne({
                attributes: ["Deal_Id", "Feature1", "Feature2", "Feature3", "Feature4"],
                where: {
                    Deal_Id: f_data.Deal_Id
                }
            }).then((obj) => {
                if (obj) {
                    let deal_info = obj.toJSON();
                    let popularDeal = {
                        Deal_Name: f_data.Deal_Name,
                        Deal_Price: f_data.Deal_Price,
                        Pop_Plan: f_data.Pop_Plan,
                        Deal_Logo: f_data.Deal_Logo,
                        feature: {
                            F1: deal_info.Feature1,
                            F2: deal_info.Feature2,
                            F3: deal_info.Feature3,
                            F4: deal_info.Feature4,
                        }
                    }
                    res.render('home', { homePage: true, data: popularDeal });
                } else {
                    let popDeal = {
                        Deal_name: f_data.Deal_Name,
                        DealPrice: f_data.Deal_Price,
                        Pop_Plan: f_data.Pop_Plan,
                        Deal_Logo: f_data.Deal_Logo
                    }
                    res.render('home', { homePage: true, data: popDeal });
                }
            }).catch(error => {
                res.render('home', { homePage: true });
            });
        } else res.render("home", { data: validData, layout: false });
    } else {
        res.render('home', { homePage: true });
    }
});

app.get("/edit/:id", ensureLogin, ensureAdmin, async (req, res) => {
    let deal_id = req.params.id;
    if (!deal_id) {
        res.redirect("/deal");
        return;
    }
    let deal = await DEALS.findOne({ where: { Deal_Id: deal_id } });
    if (deal) {
        deal = deal.toJSON();
    } else {
        res.redirect("/deal");
        return;
    }

    let description = await DESCRIPTION.findOne({ where: { Deal_Id: deal_id } });
    if (description) {
        description = description.toJSON();
    } else {
        res.redirect("/deal");
        return;
    }
    let data = {
        Deal_Id: deal.Deal_Id,
        Deal_Name: deal.Deal_Name,
        Deal_Price: deal.Deal_Price,
        Pop_Plan: deal.Pop_Plan,
        Description_Id: description.Description_Id,
        F1: description.Feature1,
        F2: description.Feature2,
        F3: description.Feature3,
        F4: description.Feature4
    };

    res.render('admin', { adminPage: true, data: data });
});

app.post("/edit/:id", ensureLogin, ensureAdmin, async (req, res) => {
    var form = new formidable.IncomingForm();
    form.parse(req, async function (err, fields, files) {
        if (err) {
            res.render('admin', { adminPage: true, submitError: true });
            return;
        }

        var data = fields;
        if (data.Pop_Plan) {
            data.Pop_Plan = true;
        } else {
            data.Pop_Plan = false;
        }
        if (files.logo && files.logo.size > 0) {
            var fileData = fs.readFileSync(files.logo.filepath);
            if (fileData) {
                var base64 = files.logo.mimetype + ';base64,' + fileData.toString('base64');
                data.Deal_Logo = base64;
            }
        }

        if (data.Pop_Plan) {
            DEALS.update({ Pop_Plan: false }, {
                where: {
                    Pop_Plan: true
                }
            }).then(updatedDeal => {
            }).catch(error => {
                console.log('Failed to update old pop deals: ', error);
            });
        }


        let updateDeal = {
            Deal_Name: data.Deal_Name,
            Deal_Price: data.Deal_Price,
            Pop_Plan: data.Pop_Plan
        }


        if (data.Deal_Logo) {
            updateDeal.Deal_Logo = data.Deal_Logo
        }
        await DEALS.update(updateDeal, {
            where: {
                Deal_Id: data.Deal_Id
            }
        });

        await DESCRIPTION.update({
            Deal_Id: data.Deal_Id,
            Feature1: data.Feature1,
            Feature2: data.Feature2,
            Feature3: data.Feature3,
            Feature4: data.Feature4
        },
            {
                where: {
                    Deal_Id: data.Deal_Id
                }
            });

        res.redirect('/deals');
    });
});

// "/deals"
app.get("/deals", async (req, res) => {
    let data = {
        deals: []
    };
    let show_edit = false;
    if (req.session && req.session.role === 'ADMIN') {
        show_edit = true;
    }

    let all_deals = [];
    all_deals = await DEALS.findAll().then((rows) => {
        return rows.map(x => x.dataValues);
    });

    // CREATING AND PUSHING PACKAGES INFORMATION TO DATA OBJECT
    for (let i = 0; i < all_deals.length; i++) {
        let deal = all_deals[i];

        let description = await DESCRIPTION.findOne({ where: { Deal_Id: deal.Deal_Id } });
        let deal_info = {};
        if (description) {
            deal_info = description.toJSON();
        }

        let TEMP = {
            Deal_Id: deal.Deal_Id,
            Deal_Name: deal.Deal_Name,
            Deal_Price: deal.Deal_Price,
            Pop_Plan: deal.Pop_Plan,
            Deal_Logo: deal.Deal_Logo,
            Allow_Edit: show_edit,
            feature: {
                F1: deal_info.Feature1,
                F2: deal_info.Feature2,
                F3: deal_info.Feature3,
                F4: deal_info.Feature4,
            }
        };
        data.deals.push(TEMP);
    }

    res.render('deals', { dealPage: true, data: data });
});

// "/honesty"
app.get("/honesty", (req, res) => {
    res.render('honesty', { layout: false });
});

// "/about"
app.get("/about", (req, res) => {
    res.render('about', { layout: false });
});

// "/login"
app.get("/login", (req, res) => {
    // if user is logged in redirect to deals
    if (req.session.user) {
        res.redirect('/deals');
        return;
    }
    res.render('login', { loginPage: true });
});

// The login route that adds the user to the session
app.post("/login", async (req, res) => {
    const email = req.body.email;
    const password = req.body.password;

    if (!email || !password) {
        // Render 'missing credentials'
        return res.render("login", { errorMsg: "Missing credentials." });
    }
    
    let userFound = await users.findOne({ where: { email: email.toLowerCase()} });

    if (userFound) {
        let user = userFound.toJSON();
        let passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return res.render("login", { loginPage: true, errorMsg: "Invalid username or password!"});    
        }
        // Add the user on the session and redirect them to the dashboard page.
        req.session = {
            name: user.name,
            email: user.email,
            role: user.role
        };

        res.redirect("/dashboard");
    } else {
        return res.render("login", { loginPage: true, errorMsg: "Invalid username or password!"});
    }
});

// Log a user out by destroying their session
// and redirecting them to /login
app.get("/logout", function (req, res) {
    req.session.reset();
    res.redirect("/login");
});
// "/registration"
app.get("/signup", (req, res) => {
    res.render('signup', { signupPage: true });
});

// VALIDATION FOR REGISTRATION FORM 
app.post("/signup", async function (req, res) {
    //     // Accessing element 
    let name = req.body.name;
    let postal = req.body.postalcode;
    let email = req.body.email;
    let password = req.body.password;
    let city = req.body.city;

    // Data object
    let validData = {
        nullCheck: false,
        nameCheck: false,
        postalCheck: false,
        emailCheck: false,
        passwordCheck: false,
        cityCheck: false
    };

    // Validations for form 
    if (name == "" || postal == "" || email == "" || password == "" || city == "") validData.nullCheck = true;
    else {
        if (/[!@#$%\^&*0-9]/.test(name) == true) validData.nameCheck = true;
        if (/^[A-Z][0-9][A-Z] [0-9][A-Z][0-9]/.test(postal) == false) validData.postalCheck = true;
        if (/^[a-zA-Z0-9]*@[a-zA-Z]+.[a-z]+/.test(email) == false) validData.emailCheck = true;
        if ((password.length < 6 || password.length > 8) || /[@#$*]+/.test(password) == false) validData.passwordCheck = true;
        if (/[0-9!@#$%^&*]+/.test(city) == true) validData.cityCheck = true;
    }

    // Criteria whether to redirect or render
    if (validData.nullCheck == false &&
        validData.nameCheck == false &&
        validData.emailCheck == false &&
        validData.cityCheck == false &&
        validData.passwordCheck == false &&
        validData.postalCheck == false) {
        
        const encPassword = await bcrypt.hash(password, 10);
        users.create({
            name: name,
            email: email,
            password: encPassword,
            role: 'USER'
        }).then((data) => {
            customers.create({
                name: name,
                email: email,
                password: null,
                city: city,
                postal: postal,
            }).then((data) => {
                return res.redirect("/");
            });
        });
    }
    else {
        res.render("signup", { signupPage: true, data: validData });
    }

});


// USER DASHBOARD
app.get('/dashboard', ensureLogin, async function (req, res) {
    let data = {
        name: '',
        email: '',
        city: '',
        postal: '',
        role: ''
    };

    let customer = await customers.findOne({ where: { email: req.session.email }});
    if (customer) {
        let temp = customer.toJSON();
        data.name = temp.name;
        data.email = temp.email;
        data.city = temp.city;
        data.postal = temp.postal;
        data.role = req.session.role
    }

    res.render('dashboard', { dashboardPage: true, data: data });
});

// USER CART
app.get('/cart', ensureLogin, async function (req, res) {
    let data = {
        deals: [],
        summary: {
            deals: [],
            total: 0
        }
    };
    if (req.session.carts) {
        let dbDeals = [];
        let dealIds = req.session.carts.map(deal => deal.Id);
        dbDeals = await DEALS.findAll({ where: { Deal_Id: dealIds }}).then((rows) => {
            return rows.map(x => x.dataValues);
        });
        
        if (dbDeals) {
            // CREATING AND PUSHING PACKAGES INFORMATION TO DATA OBJECT
            for (let i = 0; i < dbDeals.length; i++) {
                let deal = dbDeals[i];
                let sessionDeal =  req.session.carts.find(d => d.Id == deal.Deal_Id);

                let TEMP = {
                    Deal_Id: deal.Deal_Id,
                    Deal_Name: deal.Deal_Name,
                    Deal_Price: deal.Deal_Price,
                    Pop_Plan: deal.Pop_Plan,
                    Plan_Prices: {
                        F1: deal.Deal_Price,
                        F2: (deal.Deal_Price * 0.95).toFixed(2),
                        F3: (deal.Deal_Price * 0.90).toFixed(2),
                        F4: (deal.Deal_Price * 0.85).toFixed(2)
                    }
                };
                
                let name = '';
                if (sessionDeal.Plan == 'F1') {
                    name = '1 Month';
                } else if (sessionDeal.Plan == 'F2') {
                    name = '12 Months';
                } else if (sessionDeal.Plan == 'F3') {
                    name = '24 Months';
                } else {
                    name = '36 Months';
                }
                data.deals.push(TEMP);
                let TEMP2 = {
                    Id: deal.Deal_Id,
                    Name: deal.Deal_Name,
                    Total: +sessionDeal.Price,
                    Plan_Name: name
                };
                data.summary.deals.push(TEMP2);
            }   
        }
    }

    if (data.summary.deals) {
        let total = 0;
        for (let i=0; i < data.summary.deals.length; i++) {
            total += data.summary.deals[i].Total;
        }
        data.summary.total = total.toFixed(2);
    }
    res.render('cart', { data: data });
});

app.get('/addTocart/:dealId/:dealPrice', ensureLogin, function (req, res) {
    let dealId = req.params.dealId;
    let price = req.params.dealPrice;

    if (dealId) {
        if (!req.session || !req.session.carts) {
            req.session.carts = [];
        }
        let exists = req.session.carts.find(deal => deal.Id == dealId);
        if (!exists) {
            req.session.carts.push({Id: dealId, Plan: 'F1', Price: price});
        }
    }
    res.redirect("/deals");
});

app.post('/recalculateTotal', ensureLogin, async function (req, res) {
    let dealId = req.body.Deal_Id;
    let option = req.body.Plan_Option;
    let price = +req.body.Plan_Price;
    
    let data = {
        Deal_Id: dealId,
        Name: '',
        Price: price,
        Total: 0
    }

    for (let i = 0; i < req.session.carts.length; i++) {
        if (dealId == req.session.carts[i].Id) {
            req.session.carts[i].Plan = option;
            req.session.carts[i].Price = price;
        }
        let deal = req.session.carts[i];
        let name = '';
        if (deal.Plan == 'F1') {
            name = '1 Month';
        } else if (deal.Plan == 'F2') {
            name = '12 Months';
        } else if (deal.Plan == 'F3') {``
            name = '24 Months';
        } else {
            name = '36 Months';
        }
        data.Name = name;
        data.Total += +deal.Price;
    }
    data.Total = data.Total.toFixed(2);
    return res.send(data);
});

app.get('/checkout', ensureLogin, async function (req, res) {
    let email = req.session.email;
    for (let i = 0; i < req.session.carts.length; i++) {
        let deal = req.session.carts[i];
        console.log('deal price: ', {
            user_Email: email,
            plan_Name: deal.Plan,
            plan_Price: deal.Price
        });
        await orders.create({
            user_Email: email,
            plan_Name: deal.Plan,
            plan_Price: deal.Price
        });
    }
    let dbOrders = await orders.findAll({ where: { user_Email: email }}).then((rows) => {
        return rows.map(x => x.dataValues);
    });
    console.log('created orders: ', dbOrders);
    req.session.carts = [];
    res.redirect('/dashboard');
});

// setup http server to listen on HTTP_PORT
sequelize_ob.sync({ force: false }).then(async () => {
     //Sync database with ADMIN user
    //   const encPassword = await bcrypt.hash('Im@ge012', 10);
    //   users.create({
    //       name: 'Admin',
    //       email: 'tarang@patel.com',
    //       password: encPassword,
    //       role: 'ADMIN'
    //   }).then(x => {console.log('created user: ', x)});
    //   customers.create({
    //       name: 'Admin',
    //       email: 'tarang@patel.com',
    //       password: null,
    //       city: 'Mississauga',
    //       postal: 'A1B 2C3',
    //   }).then(x => {
    //       console.log('created customer: ', x);
    //   });
    // tarang@patel.com => Im@ge01

    
    app.listen(HTTP_PORT);
})

