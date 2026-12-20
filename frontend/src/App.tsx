import { Center, Stack, Title } from '@mantine/core'

export default function App() {
  const word: string = 123;
  console.log(word);

  return (
    <Center h="100vh">
      <Stack align="center">
        <Title>SMART DICTIONARY</Title>
      </Stack>
    </Center>
  )
}
