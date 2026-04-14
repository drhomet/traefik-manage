import http from 'node:http'

/** Make an HTTP request to the Docker socket and return parsed JSON */
export async function dockerFetch<T = unknown>(socketPath: string, path: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        socketPath,
        path,
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      },
      (res) => {
        let data = ''
        res.on('data', (chunk) => { data += chunk })
        res.on('end', () => {
          try {
            resolve(JSON.parse(data) as T)
          } catch (err) {
            reject(new Error(`Failed to parse Docker API response: ${data}`))
          }
        })
      },
    )
    req.on('error', reject)
    req.end()
  })
}
