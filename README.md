## Software Requirements
Nodejs Latest LTS Version  
Shopify CLI  
Shopify Partner Account and Development Store  

## Development Instructions
Clone the repository  
Generate your config file - `shopify app config link`  
Install project dependencies - `npm install`  
Run local dev server - `shopify app dev`

##Checkout Functionality
Create 2 product. 
- Products 1 title: Image-addon, add product variant Option name:Type, Option value: Image Addon and give variant a price$
- Products 2 title: Text-addon, add product variant Option name:Type, Option value: Text Addon and give variant a price$
  
##Changed files
InformationSidebar.jsx; app.CartManager.jsx; app.customiser.$id.jsx, CheckoutButton.jsx; AddCartButton.jsx

## Create new development app in admin dashboard with following access scopes:  
unauthenticated_read_product_listings, unauthenticated_write_checkouts, unauthenticated_read_checkouts  

## Generate Storefront API access token and insert into following code in the .env file, 
## if .env file doesnt exist, create one in root directory  
VITE_SHOPIFY_APP_URL=<Store URL>  
VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN=<Storefront API access token>  

## Checkout redirect requires a password:  
In shopify admin dashboard:  
Sales channels-> Online Store -> Preferences  
use this password when prompted when checking out   

## shopify.app.toml( Order important)

[access.admin]
embedded_app_direct_api_access = true

[access.storefront]
embedded_app_direct_api_access = true

[access_scopes]  
# Learn more at https://shopify.dev/docs/apps/tools/cli/configuration#access_scopes  
scopes = "read_cart_transforms, read_products, unauthenticated_read_checkouts, unauthenticated_write_checkouts write_cart_transforms, write_products, unauthenticated_read_product_listings"

## Serving Embedded App
Install Ngrok and create account  
Add ngrok token to your pc - `ngrok config add-authtoken <token>`  
Start ngrok server - `ngrok http <port>`  
Edit file `extensions/customiser-embed/blocks/app-embed.liquid` and add in your ngrok url  
Run local dev server through ngrok - `shopify app dev --tunnel-url=<ngrok_url>:<port>`  
Enable embedded app on dev store - Online Store -> Themes -> Customise -> App Embeds -> Enable 
