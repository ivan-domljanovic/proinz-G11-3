const API_URL = import.meta.env.VITE_API_URL ?? "";
fetch(`${API_URL}/api/users`);
axios.get(`${API_URL}/api/users/123/posts?x=1`);
fetch(`${API_URL}/api/items/${id}`);