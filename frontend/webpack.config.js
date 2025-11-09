// frontend/webpack.config.js

const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const webpack = require('webpack'); // Import webpack for the DefinePlugin
const dotenv = require('dotenv');

// Load environment variables from .env.development
const env = dotenv.config({ path: './.env.development' }).parsed || {};

module.exports = {
  entry: './src/index.tsx',
  devtool: 'inline-source-map',
  devServer: {
    static: './dist',
    port: 3000,
    proxy: [
      {
        context: ['/api'],
        target: 'http://localhost:8000',
        secure: false,
        changeOrigin: true,
        pathRewrite: { '^/api': '' },
      },
    ],
  },  
  module: {
    rules: [
      { test: /\.tsx?$/, loader: 'ts-loader', exclude: /node_modules/,
        options: {
          // 💡 FIX: Tell ts-loader to ignore the "All imports in import declaration are unused" error.
          ignoreDiagnostics: [6192], 
          configFile: 'tsconfig.json' // Ensure it points to your file
        }
      },
      
      // NEW Rule 1: Handles only pure CSS files (like those from node_modules: bootstrap, leaflet)
      { 
        test: /\.css$/, 
        use: ['style-loader', 'css-loader'] // NOTE: sass-loader is removed here
      },
      
      // Rule 3: Handles image files (previously added fix)
      { 
        test: /\.(png|svg|jpg|jpeg|gif)$/i, 
        type: 'asset/resource',
      },
    ]
  },
  resolve: { extensions: ['.tsx', '.ts', '.js', '.scss'] },
  output: {
    filename: 'bundle.js',
    path: path.resolve(__dirname, 'dist'),
    clean: true
  },
  plugins: [
    new HtmlWebpackPlugin({ template: 'public/index.html' }),
    // 💡 NEW: Define global constants based on environment variables
    new webpack.DefinePlugin({
      'process.env.REACT_APP_OPENCAGE_API_KEY': JSON.stringify(env.REACT_APP_OPENCAGE_API_KEY),
    })
  ]
};