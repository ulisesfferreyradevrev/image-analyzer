#!/bin/bash

echo "🚀 Testing Account Creator Snap-in Locally"
echo "=========================================="

# Test the JSON parsing first (without DevRev API call)
echo ""
echo "📋 Test Data:"
echo '{"accounts":[{"name":"TSMC","description":"Taiwan Semiconductor Manufacturing Company","domain":"tsmc.com"},{"name":"Hyundai","description":"Automotive manufacturer","domain":"hyundai.com"}]}'

echo ""
echo "🧪 Calling local snap-in..."
echo ""

# Make the HTTP request to local server
curl -X POST http://localhost:3000/snapin_hook \
  -H "Content-Type: application/json" \
  -d @test-event.json \
  | jq . 2>/dev/null || cat

echo ""
echo "✅ Test completed!" 