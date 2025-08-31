## Software Requirements
Nodejs Latest LTS Version  
Shopify CLI  
Shopify Partner Account and Development Store  

## Development Instructions
Clone the repository  
Generate your config file - `shopify app config link`  
Install project dependencies - `npm install`  
Run local dev server - `shopify app dev`  

## Serving Embedded App
Install Ngrok and create account  
Add ngrok token to your pc - `ngrok config add-authtoken <token>`  
Start ngrok server - `ngrok http <port>`  
Edit file `extensions/customiser-embed/blocks/app-embed.liquid` and add in your ngrok url  
Run local dev server through ngrok - `shopify app dev --tunnel-url=<ngrok_url>:<port>`  
Enable embedded app on dev store - Online Store -> Themes -> Customise -> App Embeds -> Enable  


