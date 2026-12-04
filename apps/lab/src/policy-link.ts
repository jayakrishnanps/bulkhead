const BASE64_PAD_MODULUS = 4;

function bytesToBinary(bytes: Uint8Array<ArrayBuffer>): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return binary;
}

function binaryToBytes(binary: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export async function encodePolicy(text: string): Promise<string> {
  const stream = new Blob([text])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const buffer = await new Response(stream).arrayBuffer();
  const binary = bytesToBinary(new Uint8Array(buffer));
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export async function decodePolicy(code: string): Promise<string | null> {
  try {
    let base64 = code.replaceAll("-", "+").replaceAll("_", "/");
    while (base64.length % BASE64_PAD_MODULUS !== 0) {
      base64 += "=";
    }
    const binary = atob(base64);
    const bytes = binaryToBytes(binary);
    const stream = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"));
    return await new Response(stream).text();
  } catch {
    return null;
  }
}
