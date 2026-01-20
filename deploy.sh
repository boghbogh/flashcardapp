#!/bin/bash

# Deploy flashcard app to GCP App Engine
echo "Building web app..."
cd /Users/maskari/Documents/GitHub/flashcardapp/flashcard-app && npx expo export --platform web

echo "Deploying to App Engine..."
gcloud app deploy --quiet

echo ""
echo "Deployed to https://tonal-carving-308623.uc.r.appspot.com"
