import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, Card, Text, Button } from 'react-native-paper';

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider>
        <View style={styles.container}>
          <Card style={styles.card} mode="elevated">
            <Card.Content>
              <Text variant="headlineMedium">Patiencents</Text>
              <Text variant="bodyMedium" style={styles.subtitle}>
                Patience pays. 🌱
              </Text>
            </Card.Content>
            <Card.Actions>
              <Button mode="contained" icon="sprout" onPress={() => console.log('tapped')}>
                Get started
              </Button>
            </Card.Actions>
          </Card>
          <StatusBar style="auto" />
        </View>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E6F4FE',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 360,
  },
  subtitle: {
    marginTop: 4,
  },
});
