import { useState } from 'react'
import { Button, Center, Paper, Stack, Text, Title } from '@mantine/core'
import { LoginForm } from './components/LoginForm/LoginForm'

export default function App() {
  const [signedIn, setSignedIn] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')

  async function signOut() {
    setSigningOut(true)
    setError('')
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' })
      if (response.status !== 204) throw new Error('Logout failed')
      setSignedIn(false)
    } catch {
      setError('Could not sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <Center mih="100dvh" p="md">
      <Stack align="center" gap="xl" w="100%">
        <Title c="white">LearnVocab</Title>
        {signedIn ? (
          <Paper w="100%" maw={400} p="xl" radius="lg" shadow="md">
            <Stack>
              <Title order={2}>You’re signed in</Title>
              {error && (
                <Text role="alert" c="red.8" size="sm">
                  {error}
                </Text>
              )}
              <Button color="violet" onClick={signOut} loading={signingOut}>
                Sign out
              </Button>
            </Stack>
          </Paper>
        ) : (
          <LoginForm onLogin={() => setSignedIn(true)} />
        )}
      </Stack>
    </Center>
  )
}
