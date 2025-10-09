## Software Requirements
Nodejs Latest LTS Version  
Shopify CLI  
Shopify Partner Account and Store  

## Development Instructions
Clone the repository/Extract files  
Generate your config file - `shopify app config link`  
Install project dependencies - `npm install`  
Use the example-shopify.app.toml to set up the app permissions in your app.toml  
Deploy the permission changes - `shopify app build`  
                                `shopify app deploy`  
Run local dev server - `shopify app dev`  

## Generate Storefront API app with the following access scopes:  
unauthenticated_read_product_listings, unauthenticated_write_checkouts, unauthenticated_read_checkouts   

## Retrieve the Storefront API access token from that app and insert the following in the .env file:  
## (if .env file doesnt exist, create one in root directory)  
VITE_SHOPIFY_APP_URL=<Store URL>  
VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN=<Storefront API access token>  
  
## DEVELOPMENT STORES/ NO DOMAIN  
Development Stores require a password  
All stores require a domain  

## Storefront Password  
In shopify admin dashboard:  
Sales channels-> Online Store -> Preferences  
Use this password when prompted  

## Bypass domain requirement
Install Ngrok and create account  
Add ngrok token to your pc - `ngrok config add-authtoken <token>`  
Start ngrok server - `ngrok http <port>`  
Edit file `extensions/customiser-embed/blocks/app-embed.liquid` and add in your ngrok url  
Run local dev server through ngrok - `shopify app dev --tunnel-url=<ngrok_url>:<port>`  
Enable embedded app on dev store - Online Store -> Themes -> Customise -> App Embeds -> Enable 

## Setting for features  
Create product with name `ADD-ON: Text` and `ADD-ON: Image` for additional design costs  
(ensure `useAddonPricing = true` in app\customiser\components\InformationSidebar.jsx)  

Customiser is restricted to products marked with a `customiser-enabled` tag, which can added to products from the edit product page in the shopify admin dashboard.

## Export Design PNGs
Handled in app\routes\api.svgconvert.js, change location to send the designs to another destination.  

## Example Store (running locally off dev pc so uptime limited)
Shopify Admin Dashboard
Email: FlaireDemo@protonmail.com  
Password: m3gsfty9ZXGQSVj  
Storefront Password: paufah  

For Troubleshooting, email Zoe Waters, ZoeWaters21@protonmail.com  
