import { OperationContext, OperationOutput, Error_Type, ExecuteOperationInput, OutputValue, OperationBase } from "@devrev/typescript-sdk/dist/snap-ins";
import { client } from '@devrev/typescript-sdk';
import { AxiosResponse } from 'axios';
import { TimelineEntriesListResponse, TimelineEntry } from "@devrev/typescript-sdk/dist/auto-generated/beta/beta-devrev-sdk";
import axios from 'axios';
import OpenAI from 'openai';
import * as fs from 'fs';

// Try to load environment variables if available (for local development)
try {
	require('dotenv').config();
} catch (e) {
	// dotenv not available in production environment, which is fine
}


export class GetTimelineComments extends OperationBase {
	public event: any;
	private openaiClient: OpenAI;

	constructor(event: any) {
		super(event);
		
		const openaiConfig = {
			organization: process.env['OPENAI_ORG'] || 'YOUR_OPENAI_ORG_ID',
			project: process.env['OPENAI_PROJECT'] || 'YOUR_OPENAI_PROJECT_ID',
			apiKey: process.env['OPENAI_API_KEY'] || 'YOUR_OPENAI_API_KEY'
		};
		
		console.log('OpenAI Config:', {
			organization: openaiConfig.organization ? `${openaiConfig.organization.slice(0, 10)}...` : 'undefined',
			project: openaiConfig.project ? `${openaiConfig.project.slice(0, 10)}...` : 'undefined',
			apiKey: openaiConfig.apiKey ? `${openaiConfig.apiKey.slice(0, 10)}...` : 'undefined'
		});
		
		this.openaiClient = new OpenAI(openaiConfig);
	}

	override GetContext(): OperationContext {
		return super.GetContext();
	}

	private async downloadImage(url: string, filename: string): Promise<string | null> {
		console.log(`Downloading image from ${url}`);
		console.log(`Target filename: ${filename}`);
		
		try {
			// Use minimal headers for S3 signed URLs
			const response = await axios.get(url, { 
				responseType: 'arraybuffer',
				headers: {
					'User-Agent': 'Mozilla/5.0 (compatible; DevRev-SnapIn/1.0)',
				},
				timeout: 60000, // 60 second timeout for large images
				maxRedirects: 10,
				validateStatus: (status) => status < 400, // Accept any status < 400
			});
			
			console.log(`Download response status: ${response.status}`);
			console.log(`Content-Type: ${response.headers['content-type']}`);
			console.log(`Content-Length: ${response.headers['content-length']}`);
			console.log(`Data size: ${response.data.length} bytes`);
			
			// Verify we got actual image data
			if (!response.data || response.data.length === 0) {
				console.error('Downloaded data is empty');
				return null;
			}
			
			// Write file with proper error handling
			try {
				fs.writeFileSync(filename, Buffer.from(response.data));
				console.log(`Image written successfully to ${filename}`);
				
				// Verify file was written
				const stats = fs.statSync(filename);
				console.log(`File size on disk: ${stats.size} bytes`);
				
				return filename;
			} catch (writeError: any) {
				console.error(`Error writing file to ${filename}:`, writeError.message);
				return null;
			}
			
		} catch (error: any) {
			console.error(`Error downloading image from ${url}:`, {
				message: error.message,
				status: error.response?.status,
				statusText: error.response?.statusText,
				code: error.code,
				errno: error.errno,
				syscall: error.syscall
			});
			
			// Try to provide more specific error messages
			if (error.code === 'EACCES') {
				console.error('Permission denied - check file system permissions');
			} else if (error.code === 'ENOENT') {
				console.error('Directory does not exist - check temp directory path');
			} else if (error.code === 'ETIMEDOUT') {
				console.error('Download timed out - image might be too large or network is slow');
			}
			
			return null;
		}
	}

	private encodeImageToBase64(imagePath: string): string {
		const imageBuffer = fs.readFileSync(imagePath);
		return imageBuffer.toString('base64');
	}

	private async analyzeImage(imageUrl: string, prompt: string = process.env['IMAGE_ANALYSIS_PROMPT'] || "What's in this image? Describe it in detail."): Promise<any> {
		console.log(`Starting image analysis for: ${imageUrl}`);

		try {
			// Create a unique filename for each image
			const filename = `/tmp/temp_image_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.png`;
			
			// Download the image
			const downloadedFile = await this.downloadImage(imageUrl, filename);
			
			if (!downloadedFile) {
				return {
					url: imageUrl,
					analysis: '',
					success: false,
					error: 'Failed to download image - check network connectivity and URL validity'
				};
			}

			// Encode to base64
			const base64Image = this.encodeImageToBase64(downloadedFile);

			// Analyze with OpenAI
			const response = await this.openaiClient.chat.completions.create({
				model: "gpt-4o",
				messages: [{
					role: "user",
					content: [
						{ type: "text", text: prompt },
						{
							type: "image_url",
							image_url: {
								url: `data:image/png;base64,${base64Image}`
							}
						}
					]
				}],
				max_tokens: 1000
			});

			// Clean up temporary file
			try {
				fs.unlinkSync(downloadedFile);
			} catch (cleanupError) {
				console.warn(`Failed to cleanup temp file ${downloadedFile}:`, cleanupError);
			}

			return {
				url: imageUrl,
				analysis: response.choices[0].message.content || 'No analysis returned',
				success: true
			};

		} catch (error: any) {
			console.error(`Error in analyzeImage:`, {
				message: error.message,
				stack: error.stack
			});
			return {
				url: imageUrl,
				analysis: '',
				success: false,
				error: error instanceof Error ? error.message : 'Unknown error occurred'
			};
		}
	}

	private async analyzeAllImages(previewUrls: string[]): Promise<any[]> {
		if (!previewUrls || previewUrls.length === 0) {
			return [];
		}

		console.log(`Starting analysis of ${previewUrls.length} image(s)`);
		
		const results: any[] = [];
		
		for (let i = 0; i < previewUrls.length; i++) {
			const url = previewUrls[i];
			console.log(`Analyzing image ${i + 1}/${previewUrls.length}: ${url}`);
			
			const result = await this.analyzeImage(url, "Analyze this image and describe what you see. If it's a screenshot, describe the content, UI elements, and any text visible.");
			results.push(result);
			
			// Add a small delay between requests to avoid rate limiting
			if (i < previewUrls.length - 1) {
				await new Promise(resolve => setTimeout(resolve, 1000));
			}
		}
		
		console.log(`Completed analysis of ${results.length} images`);
		return results;
	}

	private async getCommentPreviewUrls(entries: TimelineEntry[], token: string, endpoint: string): Promise<any> {
		const results: any[] = [];
		
		console.log(`Processing ${entries.length} timeline entries`);
		
		for (const entry of entries) {
			if (entry.body && entry.body.trim() !== '' && entry.id) {
				console.log(`Processing timeline entry ID: ${entry.id}`);
				console.log(`Entry body preview: ${entry.body.substring(0, 100)}...`);
				
				try {
					// Step 1: Call timeline-entries.get to get the timeline entry details
					const timelineResponse = await axios.get(`${endpoint}/internal/timeline-entries.get`, {
						params: { id: entry.id },
						headers: {
							'Authorization': `Bearer ${token}`,
							'Content-Type': 'application/json'
						}
					});
					
					console.log(`Timeline entry API response for ${entry.id}:`, JSON.stringify(timelineResponse.data, null, 2));
					
					// Step 2: Extract artifacts from the timeline entry response
					// Check both entry and timeline_entry objects for artifacts
					const artifacts = timelineResponse.data?.timeline_entry?.artifacts || timelineResponse.data?.entry?.artifacts || [];
					
					if (!artifacts || artifacts.length === 0) {
						console.log(`No artifacts found for timeline entry ${entry.id}`);
						results.push({
							timeline_comment_id: entry.id,
							body_preview: entry.body.substring(0, 100),
							artifacts_found: 0,
							preview_urls: [],
							timeline_api_response: timelineResponse.data
						});
						continue;
					}
					
					console.log(`Found ${artifacts.length} artifacts for timeline entry ${entry.id}`);
					
					// Step 3: Extract preview URLs from all artifacts
					const previewUrls: string[] = [];
					const artifactDetails: any[] = [];
					
					for (const artifact of artifacts) {
						if (artifact.preview_url) {
							previewUrls.push(artifact.preview_url);
						}
						artifactDetails.push({
							artifact_id: artifact.id,
							preview_url: artifact.preview_url || null,
							file_name: artifact.file?.name || null,
							file_type: artifact.file?.type || null
						});
					}
					
					results.push({
						timeline_comment_id: entry.id,
						body_preview: entry.body.substring(0, 100),
						artifacts_found: artifacts.length,
						preview_urls: previewUrls,
						artifact_details: artifactDetails,
						timeline_api_response: timelineResponse.data
					});
					
				} catch (error: any) {
					console.error(`Error fetching data for comment ${entry.id}:`, error.message);
					results.push({
						timeline_comment_id: entry.id,
						body_preview: entry.body.substring(0, 100),
						error: error.message,
						preview_urls: []
					});
				}
			}
		}
		
		return results;
	}

	async run(context: OperationContext, input: ExecuteOperationInput): Promise<OperationOutput> {
    
		const inputData = input.data as Record<string, any>;
		const { parent_id: parentId } = inputData;
		const devrevClient = client.setupBeta({ endpoint: context.devrev_endpoint, token: context.secrets.access_token })

		console.log(`Processing parent_id: ${parentId}`);

		const idParts = parentId.split("/")
		const idType = parentId.includes("conversation") ? "CONV-" : (parentId.includes("issue") ? "ISS-" : "TKT-")
		const processedId = parentId.includes("don:") ? idType+idParts[idParts.length-1] : parentId
		
		console.log(`Processed ID for timeline query: ${processedId}`);

		const response: AxiosResponse<TimelineEntriesListResponse> = await devrevClient.timelineEntriesList({
			object: processedId
		})

		if (!response?.data?.timeline_entries) {
			return OperationOutput.fromJSON({
				error: {
					message: `Error fetching timeline_entries data for ${parentId}`,
					type: Error_Type.InvalidRequest,
				},
			});
		}

		console.log(`Found ${response.data.timeline_entries.length} timeline entries`);

		const results = await this.getCommentPreviewUrls(
			response.data.timeline_entries,
			context.secrets.access_token,
			context.devrev_endpoint
		);
		
		// Collect all preview URLs from all results
		const allPreviewUrls: string[] = [];
		results.forEach((result: any) => {
			if (result.preview_urls && Array.isArray(result.preview_urls)) {
				allPreviewUrls.push(...result.preview_urls);
			}
		});

		// Perform image analysis on all found preview URLs
		let imageAnalysisResults: any[] = [];
		if (allPreviewUrls.length > 0) {
			console.log(`Found ${allPreviewUrls.length} preview URLs, starting image analysis...`);
			imageAnalysisResults = await this.analyzeAllImages(allPreviewUrls);
		}

		// Separate successful and failed analyses
		const successfulAnalyses = imageAnalysisResults.filter(r => r.success);
		const failedAnalyses = imageAnalysisResults.filter(r => !r.success);
		
		// Extract only the analysis text from successful analyses
		const analysisResults = successfulAnalyses.map(result => result.analysis).join('\n\n');
		
		// If no successful analyses, provide a message
		const finalResponse = analysisResults || (failedAnalyses.length > 0 ? 'Image analysis failed for all images.' : 'No images found to analyze.');
		
		return OperationOutput.fromJSON({
			output: {
				values: [{ 
					"response": finalResponse
				}],
			} as OutputValue,
		})

	}
		
} 