interface ApiConfig {
    endpoint: string; // API endpoint (relative path)
    username?: string;
    password?: string;
    headers?: Record<string, string>;
}

export class ApiBaseClass {
    constructor(private defaultConfig: ApiConfig) {}

    // Helper to build final merged headers (from default and custom)
    private buildHeaders(config: ApiConfig): Headers {
        const headers = new Headers();

        // Base API key from env
        if (process.env.BASE_KEY) {
            headers.append("key", process.env.BASE_KEY);
        }

        // Basic auth if provided
        if (config.username && config.password) {
            const encoded = Buffer.from(`${config.username}:${config.password}`).toString("base64");
            headers.append("Authorization", `Basic ${encoded}`);
        }

        // Append any custom headers
        if (config.headers) {
            for (const [key, value] of Object.entries(config.headers)) {
                headers.append(key, value);
            }
        }

        return headers;
    }

    // Core method to perform the actual fetch call
    private async callApi(
        method: string,
        config?: Partial<ApiConfig>,
        body: any = null,
        customFetchOptions: RequestInit = {}
    ): Promise<any> {
        // Merge defaultConfig with provided config
        const finalConfig: ApiConfig = {
            ...this.defaultConfig,
            ...config,
            headers: {
                ...(this.defaultConfig.headers || {}),
                ...(config?.headers || {}),
            },
        };

        const headers = this.buildHeaders(finalConfig);

        const fetchOptions: RequestInit = {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
            ...customFetchOptions,
        };

        try {
            const response = await fetch(`${process.env.BASE_URL}${finalConfig.endpoint}`, fetchOptions);

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Request failed with status ${response.status}: ${errorText}`);
            }

            // Handle empty responses (e.g., 204 No Content)
            if (response.status === 204) return null;

            return await response.json();
        } catch (error) {
            console.error("API Error:", error);
            throw error;
        }
    }

    // Convenience methods for each HTTP verb
    async get(config?: Partial<ApiConfig>, customFetchOptions?: RequestInit): Promise<any> {
        return this.callApi("GET", config, null, customFetchOptions);
    }

    async post(body: any, config?: Partial<ApiConfig>, customFetchOptions?: RequestInit): Promise<any> {
        return this.callApi("POST", config, body, customFetchOptions);
    }

    async put(body: any, config?: Partial<ApiConfig>, customFetchOptions?: RequestInit): Promise<any> {
        return this.callApi("PUT", config, body, customFetchOptions);
    }

    async delete(body?: any, config?: Partial<ApiConfig>, customFetchOptions?: RequestInit): Promise<any> {
        return this.callApi("DELETE", config, body, customFetchOptions);
    }
}
