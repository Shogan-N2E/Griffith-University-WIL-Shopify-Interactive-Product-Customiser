# Development instructions
## Get your instance files
Install Shopify CLI  
Create a new app `shopify app init`  
Select Remix App and Javascript  
Copy the files `shopify.app.toml` and `shopify.web.toml`  

## Clone the project
Clone this repository  
Paste those two files into the root directory  

## Run development store
Run local server `shopify app dev`

## Version Changes and Instructions:

## ADDED FILES
app/routes/app.storefront.jsx  
app/routes/utils/AddCartButton.jsx
app/routes/utils/CheckoutButton.jsx  
app/routes/utils/ShopifyFetch_Admin.jsx  
app/routes/utils/ShopifyFetch_Storefront.jsx  

## Create new development app in admin dashboard with following access scopes:  
unauthenticated_read_product_listings, unauthenticated_write_checkouts, unauthenticated_read_checkouts  

## Generate Storefront API access token and insert into following code in the .env file  
VITE_SHOPIFY_APP_URL=<Store URL>  
VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN=<Storefront API access token>  

## Route is 
https://admin.shopify.com/store/<your store url/apps/your app name>app/storefront  

## Checkout redirect requires a password:  
In shopify admin dashboard:  
Sales channels-> Online Store -> Preferences  
use this password when prompted when checking out   

## shopify.app.toml

[access.storefront]  
embedded_app_direct_api_access = true  

[access_scopes]  
# Learn more at https://shopify.dev/docs/apps/tools/cli/configuration#access_scopes  
scopes = "read_cart_transforms, read_products, unauthenticated_read_checkouts, unauthenticated_write_checkouts write_cart_transforms, write_products, unauthenticated_read_product_listings"


 