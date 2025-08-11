# Environment Variables Setup

## Quick Setup

1. Create a `.env` file in the `code/` directory
2. Copy the contents from `config.sample.js` and convert to `.env` format:

```bash
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_ORG=org-Vg6I7IHhE9pJ3P3OPrpZ0YQm
OPENAI_PROJECT=proj_ZkkjCWJa79PM7Gybe9HWXi23

# DevRev Configuration  
DEVREV_ORG=learntofly
DEVREV_PROJECT=your_project_name_here

# Image Analysis Configuration
IMAGE_ANALYSIS_PROMPT=What's in this image? Describe it in detail.
```

## Important Notes

- Replace `your_openai_api_key_here` with your actual OpenAI API key
- The snap-in will now output **only the image analysis results** (not debug info)
- If multiple images are found, analyses will be separated by double newlines
- Make sure your `.env` file is in the `code/` directory (same level as `package.json`)

## Testing

After setting up the `.env` file, the snap-in will:
1. Use your environment variables for OpenAI configuration
2. Return only the analysis text (clean output)
3. Handle multiple images with combined analysis results 