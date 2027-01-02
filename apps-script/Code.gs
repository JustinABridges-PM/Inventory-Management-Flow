/**
 * Trio TCG Inventory app: entry point, access control and settings.
 *
 * Script properties (Project Settings > Script properties):
 *   SHEET_ID  the ID of the "Trio Inventory System (database)" Google Sheet
 *   USERS     approved accounts and their initials, e.g.
 *             "triotcgames@gmail.com=JB, someone@gmail.com=ZB"
 * No business data lives in this code or in the GitHub repo.
 */

function doGet() {
  var user = currentUser_();
  if (!user.allowed) {
    var denied = HtmlService.createTemplateFromFile('NoAccess');
    denied.email = user.email || 'this account';
    return denied.evaluate().setTitle('Trio TCG Inventory');
  }
  var page = HtmlService.createTemplateFromFile('Index');
  page.initials = user.initials;
  return page.evaluate()
    .setTitle('Trio TCG Inventory')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Lets one HTML file pull in another: <?!= include('Styles') ?> */
function include(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

function settings_() {
  var props = PropertiesService.getScriptProperties();
  var sheetId = props.getProperty('SHEET_ID');
  if (!sheetId) throw new Error('SHEET_ID is not set. Add it under Project Settings > Script properties.');
  var users = {};
  String(props.getProperty('USERS') || '').split(',').forEach(function (pair) {
    var parts = pair.split('=');
    if (parts.length === 2) users[parts[0].trim().toLowerCase()] = parts[1].trim();
  });
  return { sheetId: sheetId, users: users };
}

function currentUser_() {
  var email = String(Session.getActiveUser().getEmail() || '').toLowerCase();
  var users = settings_().users;
  return { email: email, allowed: !!users[email], initials: users[email] || '' };
}

/** Every function the page calls goes through this, so access is checked on each call. */
function guard_(fn) {
  var user = currentUser_();
  if (!user.allowed) throw new Error('This Google account is not approved for the Trio inventory app.');
  return fn(user);
}
