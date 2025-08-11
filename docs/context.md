# Snap-In Project: Minimal Template

## Objective

This project implements a minimal DevRev snap-in template. It includes a single operation: **Get Timeline Comments**. This operation fetches timeline comments for a given object using the DevRev SDK and TypeScript.

---

## Step-by-Step Implementation

### 1. Project Setup and Authentication

Create the project directory:

```bash
mkdir snap-in-template
cd snap-in-template
```

Authenticate to DevRev:

```bash
devrev profiles authenticate -o <your-org-slug> -u <your-email>
```

---

### 2. Snap-In Package Initialization

Create a snap-in package:

```bash
devrev snap_in_package create-one --slug snap-in-template | jq .
```

Initialize the snap-in version structure:

```bash
devrev snap_in_version init
```

---

### 3. Manifest Configuration (`manifest.yaml`)

A correctly configured manifest is crucial. Here is the minimal manifest for this template:

```yaml
version: "2"
name: "Snap-In Template"
description: |
  A minimal DevRev snap-in template. This template includes a single operation: Get Timeline Comments.

service_account:
  display_name: Snap-In Template

functions:
  - name: operation_handler
    description: function to handle operations

operations:
  - name: get_timeline_comments
    display_name: Get Timeline Comments
    description: Get the parent object comments
    slug: get_timeline_comments
    function: operation_handler
    type: action
    inputs:
      fields:
        - name: parent_id
          description: The object id that contains the comments.
          field_type: text
          is_required: true
          ui:
            display_name: Parent Id
    outputs:
      fields:
        - name: response
          field_type: text
          ui:
            display_name: Response
```

---

### 4. Source Code Files

The core logic resides in `code/src/operations/get_timeline_comments.ts`. This file handles:
*   Receiving a `parent_id` string.
*   Fetching timeline comments for the given object using the DevRev SDK.
*   Returning the comments as a JSON string.

---

### 5. Build and Deploy

Install dependencies and compile the snap-in:

```bash
npm install
```

Create the first snap-in version:

```bash
devrev snap_in_version create-one --path ./
```

Create and deploy the draft:

```bash
devrev snap_in draft
```
Open the URL provided to complete the deployment.

---

## Best Practices

*   **Error Handling**: Validate all inputs, especially object IDs. Return descriptive errors.
*   **Type Safety**: Use TypeScript interfaces for all inputs and outputs.

---

## Updating the Snap-In

To update the snap-in after making changes to the code or configuration, use the following command:

```bash
devrev snap_in update [id]
```

- The `[id]` parameter is optional. If not provided, the command uses the snap-in id stored in the snap-in context.
- Replace `[id]` with the unique identifier of your snap-in if you want to specify it explicitly (you can find this in the DevRev dashboard or from previous CLI outputs).
- This command will update the snap-in in your DevRev org with the latest code and configuration.

**Note:** Always ensure you have built and packaged your snap-in before running the update command if your workflow requires it.

---

## Creating a Snap-In Draft Instance

To create a snap-in draft instance, run the following command:

```bash
devrev snap_in draft --snap_in_version [id]
```

For example:

```bash
devrev snap_in draft | jq .
```

**Additional flags:**
- `--snap_in_version [id]`: Optional. If not provided, it uses the snap-in version ID from the snap-in context.

**Best Practice:**
- Save the snap-in version ID for future reference. When creating new versions, increment the version number sequentially (e.g., start with version 1, then 2, then 3, etc.).

---

## Deleting a Snap-In

To delete a snap-in, run the following command:

```bash
devrev snap_in delete-one [id] [--force]
```

- `[id]` is optional. If not provided, it uses the id stored in the snap-in context.
- The `--force` flag deletes the snap-in even if the deactivate hook fails. If the flag isn't specified, then the snap-in moves to the Error state if the deactivate hook fails.

---

## Troubleshooting: Non-Published Snap-In Version Blocking New Version Creation

If you see an error like:

```
{"debug_message":"cannot create a new snap_in_version under snap_in_package ... because there is already a non-published snap_in_version under it","message":"Bad Request","type":"bad_request"}
```

**What this means:**
- DevRev only allows one non-published (draft or not yet finalized) snap-in version per package at a time.

**How to resolve:**
1. List all snap-in versions for your package:
   ```bash
   devrev snap_in_version list --package <your-package-id>
   ```
2. Identify the non-published (draft) version from the output.
3. Delete the blocking version:
   ```bash
   devrev snap_in_version delete --id <problem-version-id>
   ```
4. Now you can create a new snap-in version as usual:
   ```bash
   devrev snap_in_version create-one --path ./
   ```

**Tip:** Always ensure you have only one draft or non-published version per package to avoid this error.