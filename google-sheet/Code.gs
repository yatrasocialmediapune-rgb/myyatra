/**
 * MY YATRA - Refer & Earn: saves registrations from the website into this Google Sheet
 * and gives every partner a unique code. Free: runs inside the client's own Google account.
 * Setup steps: see SETUP.md next to this file.
 */
var PARTNERS = 'Partners';
var BOOKINGS = 'Bookings';
var MAX_NEW_PER_DAY = 300; // stops a spam robot from filling the sheet

/** Run this once by hand: it creates the two tabs and asks for permission. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var p = ss.getSheetByName(PARTNERS);
  if (!p) {
    p = ss.insertSheet(PARTNERS);
    p.getRange('A:G').setNumberFormat('@');
    head_(p, ['Referral code', 'Full name', 'WhatsApp number', 'City', 'Instagram / group', 'Language', 'Registered on']);
  }
  var b = ss.getSheetByName(BOOKINGS);
  if (!b) {
    b = ss.insertSheet(BOOKINGS);
    head_(b, ['Booking date', 'Referral code', 'Referred by', 'Referrer WhatsApp', 'Traveller name', 'Trip', 'People', 'Booking status', 'Reward', 'Reward status', 'Paid on', 'Notes']);
    // Type a code in column B and the partner's name and number fill in by themselves.
    b.getRange('C2').setFormula('=ARRAYFORMULA(IF(B2:B="","",IFERROR(VLOOKUP(TRIM(UPPER(B2:B)),Partners!A:C,2,FALSE),"Code not found")))');
    b.getRange('D2').setFormula('=ARRAYFORMULA(IF(B2:B="","",IFERROR(VLOOKUP(TRIM(UPPER(B2:B)),Partners!A:C,3,FALSE),"")))');
    list_(b, 'H2:H1000', ['Enquiry', 'Confirmed', 'Fully paid', 'Trip completed', 'Cancelled']);
    list_(b, 'I2:I1000', ['₹500 cash', '₹1,000 off next trip', '1 free seat (group 10+)']);
    list_(b, 'J2:J1000', ['Waiting', 'Due', 'Paid', 'Not applicable']);
    b.getRange('A2:A1000').setNumberFormat('dd mmm yyyy');
    b.getRange('K2:K1000').setNumberFormat('dd mmm yyyy');
  }
}

/** Opening the web app address in a browser shows this, to confirm it is running. */
function doGet() { return json_({ ok: true, service: 'my-yatra-referrals' }); }

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad_request' }); }
  if (!d || typeof d !== 'object' || d.website) return json_({ ok: false, error: 'bad_request' }); // "website" is a hidden trap field
  var name = clean_(d.name, 80), city = clean_(d.city, 60), group = clean_(d.group, 100);
  var lang = /^(mr|hi|en)$/.test(d.lang) ? d.lang : '';
  var phone = String(d.phone || '').replace(/\D/g, '').slice(-10);
  if (name.length < 2 || city.length < 2 || !/^[6-9]\d{9}$/.test(phone)) return json_({ ok: false, error: 'invalid' });

  var lock = LockService.getScriptLock(); // one at a time, so two people never get the same code
  if (!lock.tryLock(15000)) return json_({ ok: false, error: 'busy' });
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PARTNERS);
    if (!sheet) return json_({ ok: false, error: 'not_set_up' });
    var last = sheet.getLastRow(), used = {}, i;
    var rows = last > 1 ? sheet.getRange(2, 1, last - 1, 3).getValues() : [];
    for (i = 0; i < rows.length; i++) {
      // Same WhatsApp number again: give back the same code.
      if (String(rows[i][2]).replace(/\D/g, '').slice(-10) === phone) return json_({ ok: true, code: String(rows[i][0]), existing: true });
      used[String(rows[i][0]).toUpperCase()] = true;
    }
    var props = PropertiesService.getScriptProperties();
    var today = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd');
    var count = props.getProperty('day') === today ? Number(props.getProperty('count') || 0) : 0;
    if (count >= MAX_NEW_PER_DAY) return json_({ ok: false, error: 'busy' });

    var code = newCode_(used);
    var row = sheet.getRange(last + 1, 1, 1, 7);
    row.setNumberFormat('@');
    row.setValues([[code, name, '91' + phone, city, group, lang, Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, HH:mm')]]);
    SpreadsheetApp.flush();
    props.setProperties({ day: today, count: String(count + 1) });
    return json_({ ok: true, code: code, existing: false });
  } finally { lock.releaseLock(); }
}

/** MY-1000 to MY-9999, then five digits once most of those are taken. */
function newCode_(used) {
  var digits = Object.keys(used).length > 6000 ? 5 : 4;
  var min = Math.pow(10, digits - 1), code;
  do { code = 'MY-' + (min + Math.floor(Math.random() * 9 * min)); } while (used[code]);
  return code;
}

/** Trims text and removes leading = + - @ so nothing typed on the website can run as a formula. */
function clean_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/^[\s=+\-@]+/, '').trim().slice(0, max);
}
function head_(sheet, names) {
  sheet.getRange(1, 1, 1, names.length).setValues([names]).setFontWeight('bold').setBackground('#0B2D50').setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
}
function list_(sheet, a1, values) {
  sheet.getRange(a1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values, true).build());
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
