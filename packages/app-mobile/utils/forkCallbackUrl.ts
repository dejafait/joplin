const normalizeForkCallbackUrl = (url: string) => url.replace(/^joplin-fork(?:-preview)?:\/\//, 'joplin://');

export default normalizeForkCallbackUrl;
