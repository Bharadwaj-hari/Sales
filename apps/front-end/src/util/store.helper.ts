
export const handleRequest = async (set: any, callback: () => Promise<void | any>, errorMessage: string) => {
    set({ isLoading: true, error: null });
    try {
        const result = await callback();
        set({ isLoading: false })
        return result
    } catch (error) {
        set({ error: errorMessage });
        return errorMessage
    } finally {
        set({ isLoading: false });
    }
};
