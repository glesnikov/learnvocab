import { useState, type FormEvent } from 'react'
import { Button, Paper, PasswordInput, Stack, Text, TextInput, Title } from '@mantine/core'

export function LoginForm({ onLogin }: { onLogin: () => void }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    const form = new FormData(event.currentTarget)
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      })

      if (response.status === 204) {
        onLogin()
      } else if (response.status === 401 || response.status === 400) {
        setError('Check your email and password and try again.')
      } else {
        setError('Sign-in is unavailable. Please try again later.')
      }
    } catch {
      setError('Could not reach LearnVocab. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Paper w="100%" maw={400} p="xl" radius="lg" shadow="md" ta="left">
      <form method="post" onSubmit={handleSubmit}>
        <Stack gap="md">
          <Title order={2} ta="center">
            Sign in
          </Title>
          <TextInput
            label="Email"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="username"
            required
            maxLength={254}
          />
          <PasswordInput
            label="Password"
            name="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            maxLength={1024}
          />
          {error && (
            <Text role="alert" c="red.8" size="sm">
              {error}
            </Text>
          )}
          <Button type="submit" fullWidth color="violet" loading={loading}>
            Sign in
          </Button>
        </Stack>
      </form>
    </Paper>
  )
}
