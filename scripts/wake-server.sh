#!/bin/bash
echo "Waking up the Render server..."
curl -s https://calcom-clone-api.onrender.com/api/health
echo "\nServer is awake!"
